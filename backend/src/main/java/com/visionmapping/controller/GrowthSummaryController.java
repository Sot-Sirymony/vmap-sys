package com.visionmapping.controller;

import com.visionmapping.dto.response.GrowthResponses.GrowthDashboardResponse;
import com.visionmapping.dto.response.GrowthResponses.MonthlySummaryResponse;
import com.visionmapping.dto.response.GrowthResponses.SetupChecklistResponse;
import com.visionmapping.dto.response.GrowthResponses.WeeklySummaryResponse;
import com.visionmapping.dto.request.GrowthRequests.GrowthSettingsRequest;
import com.visionmapping.dto.request.GrowthRequests.MonthFocusRequest;
import com.visionmapping.dto.request.GrowthRequests.VisionCheckRequest;
import com.visionmapping.dto.response.GrowthResponses.GrowthSettingsResponse;
import com.visionmapping.service.GrowthSettingsService;
import com.visionmapping.service.GrowthSummaryService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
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

    private final com.visionmapping.service.CachedViews views;
    private final GrowthSummaryService service;
    private final GrowthSettingsService settingsService;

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

    @Operation(summary = "Record the month's vision check (GW-FR-11); opens on the month's last day")
    @PutMapping(value = "/monthly/{month}/vision", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<MonthlySummaryResponse> checkVision(@PathVariable String month,
            @Valid @RequestBody VisionCheckRequest request) {
        return ResponseEntity.ok(service.checkVision(month, request.stillFits()));
    }

    @Operation(summary = "Save Focus next month (GW-FR-16); opens on the month's last day")
    @PutMapping(value = "/monthly/{month}/focus", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<MonthlySummaryResponse> saveFocus(@PathVariable String month,
            @Valid @RequestBody MonthFocusRequest request) {
        return ResponseEntity.ok(service.saveFocus(month, request.nextMonthFocus()));
    }

    @Operation(summary = "The user's growth settings (GW-FR-15)")
    @GetMapping("/settings")
    public ResponseEntity<GrowthSettingsResponse> settings() {
        return ResponseEntity.ok(settingsService.settings());
    }

    @Operation(summary = "Change the user's growth settings (GW-FR-15)")
    @PutMapping(value = "/settings", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<GrowthSettingsResponse> saveSettings(@Valid @RequestBody GrowthSettingsRequest request) {
        return ResponseEntity.ok(settingsService.save(request));
    }

    @Operation(summary = "Launch stage, this week and the three framework panels")
    @GetMapping("/dashboard")
    public ResponseEntity<GrowthDashboardResponse> dashboard() {
        return ResponseEntity.ok(service.privatePart(views.growthDashboard()));
    }

    @Operation(summary = "The guided setup checklist, in order")
    @GetMapping("/setup")
    public ResponseEntity<SetupChecklistResponse> setup() {
        return ResponseEntity.ok(service.setup());
    }
}
