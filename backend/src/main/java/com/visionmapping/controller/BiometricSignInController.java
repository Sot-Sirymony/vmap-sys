package com.visionmapping.controller;

import com.visionmapping.dto.request.BiometricSignInRequest;
import com.visionmapping.dto.response.AuthResponse;
import com.visionmapping.dto.response.PasskeyRequestOptionsResponse;
import com.visionmapping.service.passkey.PasskeySignInService;
import com.visionmapping.util.ClientIp;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V91 (BRD 91.0.0, FR-91-25 to FR-91-31): signing in with a fingerprint or face device. Public, limited per network. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/auth/biometric", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Biometric sign-in", description = "Sign in with a fingerprint or face device (passkey)")
public class BiometricSignInController {

    private final PasskeySignInService service;

    @Operation(summary = "Start signing in with a fingerprint or face device")
    @PostMapping("/options")
    public ResponseEntity<PasskeyRequestOptionsResponse> options(HttpServletRequest http) {
        return ResponseEntity.ok(service.options(ClientIp.of(http)));
    }

    @Operation(summary = "Finish signing in with the device's answer")
    @PostMapping(value = "/verify", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AuthResponse> verify(@Valid @RequestBody BiometricSignInRequest request, HttpServletRequest http) {
        return ResponseEntity.ok(service.verify(request, ClientIp.of(http)));
    }
}
