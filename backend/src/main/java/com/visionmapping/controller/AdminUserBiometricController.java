package com.visionmapping.controller;

import com.visionmapping.dto.request.BiometricRemoveRequest;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.passkey.BiometricAdminService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.RequiresStepUp;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V91 (FR-91-37): remove all of another person's fingerprint or face devices. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/users", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Admin: user two-step sign-in", description = "Reset a person's two-step sign-in")
public class AdminUserBiometricController {

    private final BiometricAdminService biometricAdminService;

    @Operation(summary = "Remove all of a person's fingerprint or face devices")
    @PostMapping(value = "/{id}/biometric-devices/remove", consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasAuthority('" + Authorities.RESET_TWO_FACTOR + "')")
    @RequiresStepUp
    public ResponseEntity<Void> remove(@PathVariable @Positive Long id, @Valid @RequestBody BiometricRemoveRequest request) {
        biometricAdminService.removeAll(id, request.reason());
        return ResponseEntity.noContent().build();
    }
}
