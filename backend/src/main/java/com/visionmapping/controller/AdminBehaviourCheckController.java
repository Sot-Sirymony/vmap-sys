package com.visionmapping.controller;

import com.visionmapping.dto.request.BehaviourAccessUpdateRequest;
import com.visionmapping.dto.response.BehaviourAccessResponse;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.behaviour.BehaviourSettingsService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.RequiresStepUp;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V92 (BRD V92.0.0, FR-92-01 to FR-92-08): the behaviour check switches on the
 * Security access page. Checked by path rule, @PreAuthorize and in the service.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/security-access/behaviour-check", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: behaviour check", description = "Switch the behaviour check on or off, for Admins or everyone, and see counts")
public class AdminBehaviourCheckController {

    private final BehaviourSettingsService behaviourSettingsService;

    @Operation(summary = "Get the behaviour check switches and counts")
    @GetMapping
    @PreAuthorize("hasAnyAuthority('" + Authorities.MANAGE_ROLES + "', '" + Authorities.VIEW_SECURITY_LOG + "')")
    public ResponseEntity<BehaviourAccessResponse> viewBehaviourCheck() {
        return ResponseEntity.ok(behaviourSettingsService.view());
    }

    @Operation(summary = "Change the behaviour check switches")
    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasAuthority('" + Authorities.MANAGE_ROLES + "')")
    @RequiresStepUp
    public ResponseEntity<BehaviourAccessResponse> updateBehaviourCheck(@Valid @RequestBody BehaviourAccessUpdateRequest request) {
        return ResponseEntity.ok(behaviourSettingsService.update(request));
    }
}
