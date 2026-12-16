package com.visionmapping.controller;

import com.visionmapping.dto.response.GrowthResponses.GrowthDashboardResponse;
import com.visionmapping.dto.response.GrowthResponses.MonthlySummaryResponse;
import com.visionmapping.dto.response.GrowthResponses.SetupChecklistResponse;
import com.visionmapping.dto.response.GrowthResponses.WeeklySummaryResponse;
import com.visionmapping.service.GrowthSummaryService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V66 (GS-FR-02, GS-FR-30 to GS-FR-32): generated summaries, the dashboard panels and the guided setup. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/growth", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Growth summaries", description = "Weekly and monthly summaries, launch stage and guided setup")
public class GrowthSummaryController {

    private final GrowthSummaryService service;

    @Operation(summary = "The weekly summary, Monday to Sunday")
    @GetMapping("/weekly")
    public ResponseEntity<WeeklySummaryResponse> weekly(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return ResponseEntity.ok(service.weekly(weekStart));
    }

    @Operation(summary = "The monthly summary; month is YYYY-MM")
    @GetMapping("/monthly")
    public ResponseEntity<MonthlySummaryResponse> monthly(@RequestParam(required = false) String month) {
        return ResponseEntity.ok(service.monthly(month));
    }

    @Operation(summary = "Launch stage, this week and the three framework panels")
    @GetMapping("/dashboard")
    public ResponseEntity<GrowthDashboardResponse> dashboard() {
        return ResponseEntity.ok(service.dashboard());
    }

    @Operation(summary = "The guided setup checklist, in order")
    @GetMapping("/setup")
    public ResponseEntity<SetupChecklistResponse> setup() {
        return ResponseEntity.ok(service.setup());
    }
}
