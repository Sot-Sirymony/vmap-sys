package com.visionmapping.controller;

import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.StreamlineResults;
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

/** V45 (FR-45-05): the product owner's Streamline report. Counts only, never plan data (D-23-3). */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/streamline-report", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: Streamline report", description = "How Streamline is used and what it achieves, as counts across users")
public class StreamlineReportController {

    private final StreamlineResults results;

    /** Days is 30, 90 or 365; anything else uses 90. */
    @Operation(summary = "Get the Streamline report")
    @GetMapping
    @PreAuthorize("hasAuthority('" + Authorities.VIEW_STREAMLINE_REPORT + "')")
    public ResponseEntity<StreamlineResponses.Report> report(@RequestParam(defaultValue = "90") int days) {
        return ResponseEntity.ok(results.report(days));
    }
}
