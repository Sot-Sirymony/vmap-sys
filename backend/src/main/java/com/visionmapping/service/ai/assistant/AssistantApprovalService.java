package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.response.AiChatTurnResponse;
import com.visionmapping.dto.response.AssistantResponses.ApprovalResult;
import com.visionmapping.dto.response.AssistantResponses.ChangeDone;
import com.visionmapping.entity.AssistantToolCall;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.exception.AiUnavailableException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AssistantToolCallRepository;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.service.ai.DreamCoachService;
import com.visionmapping.service.connector.mcp.AssistantNotices;
import com.visionmapping.service.connector.mcp.McpTool;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

/**
 * V83 (FR-83-08 to FR-83-14): the person's answer to a change card. Approve
 * makes the change, as the person, in the change log as "VMS assistant";
 * Not this records the reason. Once every card of a reply is answered, the
 * assistant gets the outcome as the person's next message and goes on.
 */
@Service
@RequiredArgsConstructor
public class AssistantApprovalService {

    static final String EXPIRED = "Not done: this request expired";
    static final String ANSWERED = "This change was already answered.";

    private final AssistantToolCallRepository calls;
    private final AssistantToolCatalog catalog;
    private final AssistantToolRunner runner;
    private final AssistantPermissionService permissions;
    private final ConnectorChangeRepository changes;
    private final DreamCoachService dreamCoach;
    private final EntityLookup lookup;
    private final Clock clock;

    public ApprovalResult approve(Long conversationId, Long callId, @Nullable String language) {
        AssistantToolCall call = pending(conversationId, callId);
        ApprovalResult early = closedOrExpired(call);
        if (early != null) {
            return early;
        }
        McpTool tool = catalog.find(call.getTool());
        Set<String> scopes = permissions.scopes(call.getUserId());
        ChangeDone done = null;
        String message = null;
        if (tool == null || !tool.allowedBy(scopes::contains)) {
            // FR-83-16: a box turned off since the card was shown.
            call.setStatus(AssistantToolCall.Status.REFUSED);
            message = tool == null ? "This change is no longer available."
                    : AssistantNotices.needs(AssistantToolLoop.missingScope(tool, scopes));
        } else {
            Long newestBefore = changes.findFirstByUserIdOrderByIdDesc(call.getUserId()).map(ConnectorChange::getId).orElse(0L);
            AssistantToolRunner.Result result = runner.run(tool, runner.map(call.getPendingInput()),
                    SecurityContextHolder.getContext().getAuthentication(), scopes, conversationId, call.getMessageId());
            if (result.error()) {
                call.setStatus(AssistantToolCall.Status.REFUSED);
                message = result.text();
            } else {
                call.setStatus(AssistantToolCall.Status.APPROVED);
                Long changeId = changes.findFirstByUserIdOrderByIdDesc(call.getUserId()).map(ConnectorChange::getId)
                        .filter(id -> id > newestBefore).orElse(null);
                call.setChangeId(changeId);
                done = new ChangeDone(call.getId(), changeId, call.getSummary() == null ? call.getTool() : call.getSummary());
            }
        }
        finish(call);
        return new ApprovalResult(call.getId(), done == null ? "FAILED" : "APPROVED", message, done,
                resumeIfAnswered(call, language));
    }

    public ApprovalResult decline(Long conversationId, Long callId, @Nullable String reason, @Nullable String language) {
        AssistantToolCall call = pending(conversationId, callId);
        ApprovalResult early = closedOrExpired(call);
        if (early != null) {
            return early;
        }
        call.setStatus(AssistantToolCall.Status.DECLINED);
        call.setDeclineReason(reason == null || reason.isBlank() ? null : reason.trim());
        finish(call);
        return new ApprovalResult(call.getId(), "DECLINED", null, null, resumeIfAnswered(call, language));
    }

    private AssistantToolCall pending(Long conversationId, Long callId) {
        return calls.findByIdAndUserId(callId, lookup.userId())
                .filter(call -> conversationId.equals(call.getConversationId()))
                .orElseThrow(() -> new ResourceNotFoundException("Change not found: " + callId));
    }

    @Nullable
    private ApprovalResult closedOrExpired(AssistantToolCall call) {
        if (call.getStatus() == AssistantToolCall.Status.EXPIRED) {
            return new ApprovalResult(call.getId(), "EXPIRED", EXPIRED, null, null);
        }
        if (call.getStatus() != AssistantToolCall.Status.PENDING) {
            return new ApprovalResult(call.getId(), call.getStatus().name(), ANSWERED, null, null);
        }
        if (call.getStartedAt().plus(AssistantToolLoop.APPROVAL_LIFETIME).isBefore(clock.instant())) {
            // FR-83-11: a card nobody answered within 30 minutes does nothing.
            call.setStatus(AssistantToolCall.Status.EXPIRED);
            finish(call);
            return new ApprovalResult(call.getId(), "EXPIRED", EXPIRED, null, null);
        }
        return null;
    }

    private void finish(AssistantToolCall call) {
        call.setPendingInput(null);
        call.setFinishedAt(clock.instant());
        calls.save(call);
    }

    /** Once no card of the reply waits, the person's answers go to the assistant as their next message. */
    @Nullable
    private AiChatTurnResponse resumeIfAnswered(AssistantToolCall call, @Nullable String language) {
        List<AssistantToolCall> siblings = calls.findByMessageIdOrderByIdAsc(call.getMessageId()).stream()
                .filter(each -> each.getPauseNumber() > 0).toList();
        Instant now = clock.instant();
        if (siblings.stream().anyMatch(each -> each.getStatus() == AssistantToolCall.Status.PENDING
                && !each.getStartedAt().plus(AssistantToolLoop.APPROVAL_LIFETIME).isBefore(now))) {
            return null;
        }
        List<String> lines = new ArrayList<>();
        for (AssistantToolCall each : siblings) {
            lines.add(line(each));
        }
        List<AssistantToolCall> root = call.getRootMessageId() == null ? siblings
                : calls.findByRootMessageIdOrderByIdAsc(call.getRootMessageId());
        int direct = (int) root.stream().filter(each -> each.getPauseNumber() > 0
                && !AssistantToolCatalog.APPLY.equals(each.getTool())).count();
        int pauses = root.stream().mapToInt(AssistantToolCall::getPauseNumber).max().orElse(0);
        try {
            return dreamCoach.resume(call.getConversationId(), String.join("\n", lines),
                    language == null ? "en" : language,
                    new AssistantToolLoop.Resume(call.getRootMessageId(), pauses, direct));
        } catch (AiUnavailableException unavailable) {
            // The change stands; the assistant just cannot answer now.
            return null;
        }
    }

    /** FR-83-09: the person's answer to one card, as the words saved in the chat. */
    static String line(AssistantToolCall call) {
        String what = call.getSummary() == null ? call.getTool() : call.getSummary();
        return switch (call.getStatus()) {
            case APPROVED -> "Approved: " + what;
            case DECLINED -> "Not this: " + what + (call.getDeclineReason() == null ? "" : ". Reason: " + call.getDeclineReason());
            case EXPIRED -> "Not done (expired): " + what;
            default -> "Not done: " + what;
        };
    }
}
