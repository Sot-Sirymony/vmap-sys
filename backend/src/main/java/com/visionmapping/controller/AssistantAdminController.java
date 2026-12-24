package com.visionmapping.controller;

import com.visionmapping.dto.response.AssistantResponses;
import com.visionmapping.dto.response.PlanBatchResponses;
import com.visionmapping.security.Authorities;
import com.visionmapping.dto.request.AssistantRequests;
import com.visionmapping.service.ai.assistant.AssistantEvalService;
import com.visionmapping.service.ai.assistant.AssistantMetricsService;
import com.visionmapping.service.batch.PlanBatchMetricsService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

/** V83 (FR-83-28) and V84 (FR-84-05): how the assistant's tools are used and how they scored, for admins. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/ai", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: AI", description = "AI metrics, approved resources, module drafts and translations")
public class AssistantAdminController {

    private final AssistantMetricsService assistantMetrics;
    private final AssistantEvalService assistantEval;
    private final PlanBatchMetricsService batchMetrics;

    /** V90 (FR-90-35): batches by week, in numbers only; a week with fewer than 10 people is withheld. */
    @Operation(summary = "Get weekly batch counts")
    @GetMapping("/batch-metrics")
    @PreAuthorize("hasAuthority('" + Authorities.VIEW_AI_REPORTS + "')")
    public ResponseEntity<PlanBatchResponses.BatchMetrics> batchMetrics() {
        return ResponseEntity.ok(batchMetrics.weekly());
    }

    @Operation(summary = "Get assistant tool metrics")
    @GetMapping("/assistant-metrics")
    @PreAuthorize("hasAuthority('" + Authorities.VIEW_AI_REPORTS + "')")
    public ResponseEntity<AssistantResponses.Metrics> assistantMetrics(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(assistantMetrics.metrics(days));
    }

    /** V84 (FR-84-05): stores one run of the assistant's test set. */
    @Operation(summary = "Store a run of the assistant's test set")
    @PostMapping(value = "/assistant-eval-runs", consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasAuthority('" + Authorities.MANAGE_AI_SETTINGS + "')")
    public ResponseEntity<AssistantResponses.EvalStatus> saveAssistantEvalRun(@Valid @RequestBody AssistantRequests.EvalRun request) {
        return ResponseEntity.ok(assistantEval.save(request));
    }

    /** V84 (FR-84-05, FR-84-06): the last run and the warnings shown before turning the tools on. */
    @Operation(summary = "Get the last run of the assistant's test set")
    @GetMapping("/assistant-eval-runs/latest")
    @PreAuthorize("hasAuthority('" + Authorities.VIEW_AI_REPORTS + "')")
    public ResponseEntity<AssistantResponses.EvalStatus> latestAssistantEvalRun() {
        return ResponseEntity.ok(assistantEval.latest());
    }
}
