package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.request.AssistantRequests;
import com.visionmapping.dto.response.AssistantResponses.Permissions;
import com.visionmapping.entity.AssistantPermission;
import com.visionmapping.entity.AssistantToolCall;
import com.visionmapping.repository.AssistantPermissionRepository;
import com.visionmapping.repository.AssistantToolCallRepository;
import com.visionmapping.service.AiSettingsService;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.util.LinkedHashSet;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V83 (D-83-5, FR-83-15 to FR-83-18): what the in-app assistant may do for
 * each person, separate from Connected apps. Without a saved choice the
 * assistant may see the plan and propose changes, each one only after approval.
 */
@Service
@RequiredArgsConstructor
public class AssistantPermissionService {

    static final String DEFAULT_SCOPES = ConnectorScopes.PLAN_READ + " " + ConnectorScopes.PLAN_WRITE;

    private final AssistantPermissionRepository permissions;
    private final AssistantToolCallRepository calls;
    private final AiSettingsService aiSettingsService;
    private final EntityLookup lookup;
    private final Clock clock;

    /** The scopes the person allows the assistant. */
    @Transactional(readOnly = true)
    public Set<String> scopes(Long userId) {
        String stored = permissions.findById(userId).map(AssistantPermission::getScopes).orElse(DEFAULT_SCOPES);
        Set<String> scopes = new LinkedHashSet<>();
        for (String part : stored.trim().split("\\s+")) {
            if (!part.isBlank()) {
                scopes.add(part);
            }
        }
        return scopes;
    }

    @Transactional(readOnly = true)
    public Permissions mine() {
        return toResponse(scopes(lookup.userId()));
    }

    /** FR-83-16: a box turned off also ends every change still waiting for approval. */
    @Transactional
    public Permissions update(AssistantRequests.Permissions request) {
        Long userId = lookup.userId();
        Set<String> scopes = new LinkedHashSet<>();
        if (request.seePlan()) {
            scopes.add(ConnectorScopes.PLAN_READ);
            if (request.changeItems()) {
                scopes.add(ConnectorScopes.PLAN_WRITE);
            }
            if (request.archive()) {
                scopes.add(ConnectorScopes.PLAN_ARCHIVE);
            }
            if (request.reflections()) {
                scopes.add(ConnectorScopes.REFLECTIONS);
            }
            if (request.sharing()) {
                scopes.add(ConnectorScopes.SHARING);
            }
            if (request.criticism()) {
                scopes.add(ConnectorScopes.CRITICISM);
            }
            ConnectorScopes.dropOrphans(scopes);
        }
        Set<String> before = scopes(userId);
        AssistantPermission saved = permissions.findById(userId)
                .orElseGet(() -> AssistantPermission.builder().userId(userId).build());
        saved.setScopes(String.join(" ", ConnectorScopes.SUPPORTED.stream().filter(scopes::contains).toList()));
        permissions.save(saved);
        if (!scopes.containsAll(before)) {
            for (AssistantToolCall pending : calls.findByUserIdAndStatus(userId, AssistantToolCall.Status.PENDING)) {
                pending.setStatus(AssistantToolCall.Status.EXPIRED);
                pending.setPendingInput(null);
                pending.setFinishedAt(clock.instant());
            }
        }
        return toResponse(scopes);
    }

    private Permissions toResponse(Set<String> scopes) {
        return new Permissions(scopes.contains(ConnectorScopes.PLAN_READ), scopes.contains(ConnectorScopes.PLAN_WRITE),
                scopes.contains(ConnectorScopes.PLAN_ARCHIVE), scopes.contains(ConnectorScopes.REFLECTIONS),
                scopes.contains(ConnectorScopes.SHARING), scopes.contains(ConnectorScopes.CRITICISM),
                // D-83-8: coaches and admins never get tools, so they are not offered the boxes.
                aiSettingsService.current().isAssistantToolsOn()
                        && com.visionmapping.service.ai.AiAccessService.assistantRole(lookup.currentUser()));
    }
}
