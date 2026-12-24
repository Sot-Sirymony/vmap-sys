package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.response.AssistantResponses.Answered;
import com.visionmapping.dto.response.AssistantResponses.Approval;
import com.visionmapping.dto.response.AssistantResponses.AssistantTurn;
import com.visionmapping.dto.response.AssistantResponses.ChangeDone;
import com.visionmapping.dto.response.AssistantResponses.Field;
import com.visionmapping.dto.response.AssistantResponses.ToolLine;
import com.visionmapping.dto.response.AssistantResponses.Warning;
import com.visionmapping.entity.AssistantToolCall;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.repository.AssistantToolCallRepository;
import com.visionmapping.repository.ConnectorChangeRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

/**
 * V84 (FR-84-07, FR-84-08, D-84-2): the assistant's part of each reply in a
 * conversation, rebuilt from its tool calls, so a reload shows the lookups, the
 * cards still waiting, the changes made (and whether they were undone) and the
 * cards answered without a change. Text in the cards is what was stored when
 * the card was shown; nothing is asked of Claude again.
 */
@Service
@RequiredArgsConstructor
public class AssistantHistoryService {

    static final String DECLINED = "You chose not to make this change.";
    static final String EXPIRED = "Not done: this request expired.";
    static final String FAILED = "Not done.";

    private final AssistantToolCallRepository calls;
    private final ConnectorChangeRepository changes;
    private final ObjectMapper objectMapper;
    private final com.visionmapping.service.batch.PlanBatchService batches;
    private final Clock clock;

    /** The assistant's part of each reply, by the reply's message id; replies without tools are left out. */
    @Transactional(readOnly = true)
    public Map<Long, AssistantTurn> turns(Long conversationId) {
        Map<Long, List<AssistantToolCall>> byReply = new LinkedHashMap<>();
        calls.findByConversationIdOrderByIdAsc(conversationId)
                .forEach(call -> byReply.computeIfAbsent(call.getMessageId(), key -> new ArrayList<>()).add(call));
        Map<Long, AssistantTurn> turns = new LinkedHashMap<>();
        Instant now = clock.instant();
        Map<Long, com.visionmapping.dto.response.PlanBatchResponses.PlanBatchView> tables = batches.ofConversation(conversationId);
        byReply.forEach((messageId, replyCalls) -> turns.put(messageId, turn(replyCalls, now).withBatch(tables.get(messageId))));
        return turns;
    }

    private AssistantTurn turn(List<AssistantToolCall> replyCalls, Instant now) {
        List<ToolLine> lines = new ArrayList<>();
        List<Approval> approvals = new ArrayList<>();
        List<ChangeDone> done = new ArrayList<>();
        List<Answered> answered = new ArrayList<>();
        for (AssistantToolCall call : replyCalls) {
            if (call.getStatus() == AssistantToolCall.Status.BATCHED) {
                // V90: its row is in the reply's table.
                continue;
            }
            String what = call.getSummary() == null ? call.getTool() : call.getSummary();
            if (call.getPauseNumber() == 0) {
                // A lookup, or a change that ran without a card; the stored line has no codes.
                lines.add(new ToolLine(AssistantToolCatalog.label(call.getTool()), call.getToolGroup(), call.getStatus().name(),
                        List.of()));
                continue;
            }
            boolean expired = call.getStartedAt().plus(AssistantToolLoop.APPROVAL_LIFETIME).isBefore(now);
            switch (call.getStatus()) {
                case PENDING -> {
                    if (expired) {
                        answered.add(new Answered(call.getId(), "EXPIRED", EXPIRED));
                    } else {
                        approvals.add(approval(call));
                    }
                }
                case APPROVED -> done.add(new ChangeDone(call.getId(), call.getChangeId(), what, undone(call)));
                case DECLINED -> answered.add(new Answered(call.getId(), "DECLINED", DECLINED));
                case EXPIRED -> answered.add(new Answered(call.getId(), "EXPIRED", EXPIRED));
                default -> answered.add(new Answered(call.getId(), "FAILED", FAILED));
            }
        }
        return new AssistantTurn(lines, approvals, done, false, null, Map.of(), answered, List.of());
    }

    private boolean undone(AssistantToolCall call) {
        return call.getChangeId() != null && changes.findById(call.getChangeId()).map(ConnectorChange::getUndoneAt).isPresent();
    }

    /** The card as it was shown, from what was stored with the call. */
    @SuppressWarnings("unchecked")
    private Approval approval(AssistantToolCall call) {
        Map<String, Object> card = call.getPreview() == null ? Map.of() : objectMapper.readValue(call.getPreview(), Map.class);
        String kind = text(card.get("kind"), "CHANGE");
        List<Field> fields = new ArrayList<>();
        if (card.get("fields") instanceof List<?> stored) {
            for (Object each : stored) {
                if (each instanceof Map<?, ?> field) {
                    fields.add(new Field(text(field.get("name"), ""), nullable(field.get("before")), nullable(field.get("after"))));
                }
            }
        }
        List<Map<String, Object>> rows = card.get("rows") instanceof List<?> stored
                ? stored.stream().filter(Map.class::isInstance).map(row -> (Map<String, Object>) row).toList() : List.of();
        List<Warning> problems = new ArrayList<>();
        if (card.get("problems") instanceof List<?> stored) {
            for (Object each : stored) {
                if (each instanceof Map<?, ?> problem) {
                    Map<String, String> params = new LinkedHashMap<>();
                    if (problem.get("params") instanceof Map<?, ?> values) {
                        values.forEach((key, value) -> params.put(String.valueOf(key), String.valueOf(value)));
                    }
                    problems.add(new Warning(text(problem.get("text"), ""), params));
                }
            }
        }
        boolean blocked = Boolean.TRUE.equals(card.get("blocked"));
        return new Approval(call.getId(), kind, text(card.get("title"), ""), nullable(card.get("itemCode")),
                nullable(card.get("itemTitle")), fields, rows, call.getStartedAt().plus(AssistantToolLoop.APPROVAL_LIFETIME),
                AssistantToolLoop.canApproveAll(kind, call.getToolGroup(), blocked), problems, blocked);
    }

    private static String text(@Nullable Object value, String fallback) {
        return value == null ? fallback : String.valueOf(value);
    }

    @Nullable
    private static String nullable(@Nullable Object value) {
        return value == null || String.valueOf(value).isEmpty() ? null : String.valueOf(value);
    }
}
