package com.visionmapping.controller;

import com.visionmapping.dto.request.AssistantRequests;
import com.visionmapping.dto.response.AssistantResponses;
import com.visionmapping.service.ai.assistant.AssistantApprovalService;
import com.visionmapping.service.ai.assistant.AssistantPermissionService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V83: the assistant's change cards (FR-83-08 to FR-83-11) and what the person
 * allows it to do (D-83-5, FR-83-15). The chat itself is in {@link AiController}.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/ai", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "AI and Dream Coach", description = "AI consent, status and the Dream Coach chat")
public class AssistantController {

    private final AssistantApprovalService approvals;
    private final AssistantPermissionService assistantPermissions;

    /** V83 (FR-83-09): makes one change the assistant asked for, then lets it go on. */
    @Operation(summary = "Approve a change the assistant asked to make")
    @PostMapping(value = "/conversations/{id}/approvals/{callId}/approve", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AssistantResponses.ApprovalResult> approve(@PathVariable @Positive Long id,
            @PathVariable @Positive Long callId, @Valid @RequestBody AssistantRequests.Approve request) {
        return ResponseEntity.ok(approvals.approve(id, callId, request.language()));
    }

    /** V84 (FR-84-10): approves two or three waiting changes of one reply, in order, then lets the assistant go on once. */
    @Operation(summary = "Approve all the waiting changes of one reply")
    @PostMapping(value = "/conversations/{id}/approvals/approve-all", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AssistantResponses.ApproveAllResult> approveAll(@PathVariable @Positive Long id,
            @Valid @RequestBody AssistantRequests.ApproveAll request) {
        return ResponseEntity.ok(approvals.approveAll(id, request.callIds(), request.language()));
    }

    /** V83 (FR-83-08): "Not this", with an optional reason. Nothing changes. */
    @Operation(summary = "Decline a change the assistant asked to make")
    @PostMapping(value = "/conversations/{id}/approvals/{callId}/decline", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AssistantResponses.ApprovalResult> decline(@PathVariable @Positive Long id,
            @PathVariable @Positive Long callId, @Valid @RequestBody AssistantRequests.Decline request) {
        return ResponseEntity.ok(approvals.decline(id, callId, request.reason(), request.language()));
    }

    /** V83 (D-83-5, FR-83-15): what the assistant may do for me. */
    @Operation(summary = "What the assistant may do")
    @GetMapping("/assistant-permissions")
    public ResponseEntity<AssistantResponses.Permissions> assistantPermissions() {
        return ResponseEntity.ok(assistantPermissions.mine());
    }

    @Operation(summary = "Change what the assistant may do")
    @PutMapping(value = "/assistant-permissions", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AssistantResponses.Permissions> updateAssistantPermissions(
            @Valid @RequestBody AssistantRequests.Permissions request) {
        return ResponseEntity.ok(assistantPermissions.update(request));
    }

}
