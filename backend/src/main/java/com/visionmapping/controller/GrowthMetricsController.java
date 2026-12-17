package com.visionmapping.controller;

import com.visionmapping.dto.response.GrowthMetricsResponses;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.GrowthMetricsService;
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

/** V67 (GW-FR-14, D-67-4): Growth metrics. Anonymous figures only, never plan data (D-23-3). */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/growth-metrics", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: Growth metrics", description = "The growth objectives as anonymous figures for one month")
public class GrowthMetricsController {

    private final GrowthMetricsService service;

    @Operation(summary = "Get Growth metrics for a month (YYYY-MM, UTC); the last full month when left out")
    @GetMapping
    @PreAuthorize("hasAuthority('" + Authorities.VIEW_GROWTH_METRICS + "')")
    public ResponseEntity<GrowthMetricsResponses.Report> report(@RequestParam(required = false) String month) {
        return ResponseEntity.ok(service.report(month));
    }
}
