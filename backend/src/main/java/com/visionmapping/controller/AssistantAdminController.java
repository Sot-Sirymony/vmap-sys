package com.visionmapping.controller;

import com.visionmapping.dto.response.AssistantResponses;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.ai.assistant.AssistantMetricsService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V83 (FR-83-28): how the assistant's tools are used, for admins. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/ai", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: AI", description = "AI metrics, approved resources, module drafts and translations")
public class AssistantAdminController {

    private final AssistantMetricsService assistantMetrics;

    @Operation(summary = "Get assistant tool metrics")
    @GetMapping("/assistant-metrics")
    @PreAuthorize("hasAuthority('" + Authorities.VIEW_AI_REPORTS + "')")
    public ResponseEntity<AssistantResponses.Metrics> assistantMetrics(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(assistantMetrics.metrics(days));
    }
}
