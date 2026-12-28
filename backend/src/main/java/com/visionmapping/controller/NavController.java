package com.visionmapping.controller;

import com.visionmapping.dto.request.SidebarPreferencesRequest;
import com.visionmapping.dto.request.SidebarVisibilityRequest;
import com.visionmapping.dto.response.NavResponses.NavAttentionResponse;
import com.visionmapping.dto.response.NavResponses.SidebarPreferencesResponse;
import com.visionmapping.dto.response.NavResponses.SidebarVisibilityResponse;
import com.visionmapping.service.NavService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V77 (BRD V77.0.0): the sidebar's saved choices and its attention counts. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/nav", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Sidebar", description = "Customise sidebar choices and the counts shown beside sidebar links")
public class NavController {

    private final com.visionmapping.service.CachedViews views;
    private final NavService service;

    @Operation(summary = "The user's sidebar choices (FR-77-12)")
    @GetMapping("/preferences")
    public ResponseEntity<SidebarPreferencesResponse> preferences() {
        return ResponseEntity.ok(service.preferences());
    }

    @Operation(summary = "Save the user's sidebar choices (FR-77-12)")
    @PutMapping(value = "/preferences", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SidebarPreferencesResponse> savePreferences(@Valid @RequestBody SidebarPreferencesRequest request) {
        return ResponseEntity.ok(service.save(request));
    }

    @Operation(summary = "Show or hide the sidebar (V126 FR-126-10)")
    @PutMapping(value = "/visibility", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SidebarVisibilityResponse> saveVisibility(@Valid @RequestBody SidebarVisibilityRequest request) {
        return ResponseEntity.ok(service.saveVisibility(request.hidden()));
    }

    @Operation(summary = "Counts for the sidebar's signals (FR-77-13); counts only, no titles")
    @GetMapping("/attention")
    public ResponseEntity<NavAttentionResponse> attention() {
        return ResponseEntity.ok(views.attention().withOpenAlerts(service.openAlerts()));
    }
}
