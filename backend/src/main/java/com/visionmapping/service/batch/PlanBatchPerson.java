package com.visionmapping.service.batch;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.OAuthGrant;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.OAuthGrantRepository;
import com.visionmapping.security.ActingAs;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.ai.GetHelpRules;
import com.visionmapping.service.ai.assistant.AssistantPageRules;
import com.visionmapping.service.ai.assistant.AssistantPermissionService;
import com.visionmapping.service.connector.ConnectorAccessService;
import com.visionmapping.service.connector.OAuthServerService;
import com.visionmapping.service.connector.mcp.AssistantCallContext;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import com.visionmapping.service.connector.mcp.McpToolException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V90 (FR-90-13, FR-90-18, NFR-90-04): runs an item as the person the batch
 * belongs to, with the boxes, the connection and the page rules that hold at
 * that moment, not those at approval.
 */
@Component
@RequiredArgsConstructor
public class PlanBatchPerson {

    static final String TURNED_OFF = "Turned off in Account → AI.";
    static final String DISCONNECTED = "The connection with Claude has ended.";

    private final AppUserRepository users;
    private final AssistantPermissionService permissions;
    private final OAuthGrantRepository grants;
    private final ConnectorAccessService access;
    private final AssistantPageRules pageRules;
    private final McpBatchOps ops;
    private final ObjectMapper objectMapper;

    public <T> T run(PlanBatch batch, McpBatchOps.Row row, Supplier<T> work) {
        AppUser user = users.findById(batch.getUserId()).filter(found -> found.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new McpToolException("This account is not active.", McpToolException.Reason.NOT_ALLOWED));
        if (batch.getSource() == PlanBatch.Source.CONNECTOR) {
            OAuthGrant grant = batch.getGrantId() == null ? null : grants.findOwned(batch.getGrantId(), user.getId()).orElse(null);
            if (grant == null || !grant.isActive() || !access.allows(user) || !ops.allowed(row, grant.scopeSet()::contains)) {
                throw new McpToolException(DISCONNECTED, McpToolException.Reason.NOT_ALLOWED);
            }
            return as(new ConnectorAuthentication(new OAuthServerService.Access(user, grant, grant.scopeSet())), work);
        }
        Set<String> scopes = permissions.scopes(user.getId());
        if (!ops.allowed(row, scopes::contains)) {
            throw new McpToolException(TURNED_OFF, McpToolException.Reason.NOT_ALLOWED);
        }
        PlanBatchErrors.Failure broken = pageRule(batch.getPage(), row);
        if (broken != null) {
            throw new McpToolException(broken.message());
        }
        return ActingAs.user(user, () -> AssistantCallContext.run(
                new AssistantCallContext.Call(scopes, batch.getConversationId(), batch.getMessageId()), work));
    }

    /** V84 (FR-84-22): the first Must rule of the page the row breaks, or null. */
    @SuppressWarnings("unchecked")
    public PlanBatchErrors.@Nullable Failure pageRule(@Nullable String page, McpBatchOps.Row row) {
        if (page == null) {
            return null;
        }
        Map<String, Object> input = objectMapper.convertValue(row.input(), Map.class);
        List<com.visionmapping.dto.response.GetHelpResponses.RuleResult> broken = pageRules.check(page, row.tool(), input);
        if (!GetHelpRules.mustFails(broken)) {
            return null;
        }
        List<String> words = AssistantPageRules.problems(broken).stream().map(PlanBatchPerson::words).toList();
        return new PlanBatchErrors.Failure(com.visionmapping.entity.PlanBatchItem.FailureKind.FIX_INPUT, String.join(" ", words));
    }

    private static String words(com.visionmapping.dto.response.AssistantResponses.Warning warning) {
        String text = warning.text();
        for (Map.Entry<String, String> param : warning.params().entrySet()) {
            text = text.replace("{" + param.getKey() + "}", param.getValue());
        }
        return text;
    }

    private static <T> T as(ConnectorAuthentication authentication, Supplier<T> work) {
        SecurityContext before = SecurityContextHolder.getContext();
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        try {
            return work.get();
        } finally {
            SecurityContextHolder.setContext(before);
        }
    }

    JsonNode read(String json) {
        return objectMapper.readTree(json);
    }

    String write(Object value) {
        return objectMapper.writeValueAsString(value);
    }

    <T> T read(String json, Class<T> type) {
        return objectMapper.readValue(json, type);
    }
}
