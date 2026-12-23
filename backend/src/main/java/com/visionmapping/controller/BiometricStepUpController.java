package com.visionmapping.controller;

import com.visionmapping.dto.request.BiometricStepUpOptionsRequest;
import com.visionmapping.dto.request.BiometricStepUpVerifyRequest;
import com.visionmapping.dto.response.PasskeyRequestOptionsResponse;
import com.visionmapping.dto.response.StepUpVerifyResponse;
import com.visionmapping.service.passkey.PasskeyStepUpService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V91 (BRD 91.0.0, FR-91-33 to FR-91-35): "Verify it's you" with a fingerprint or face device. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/account/step-up/biometric", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Verify it is you", description = "Codes that confirm a sensitive action")
public class BiometricStepUpController {

    private final PasskeyStepUpService service;

    @Operation(summary = "Start 'Verify it is you' with a fingerprint or face device")
    @PostMapping(value = "/options", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PasskeyRequestOptionsResponse> options(@Valid @RequestBody BiometricStepUpOptionsRequest request) {
        return ResponseEntity.ok(service.options(request.action()));
    }

    @Operation(summary = "Finish 'Verify it is you' with the device's answer")
    @PostMapping(value = "/verify", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StepUpVerifyResponse> verify(@Valid @RequestBody BiometricStepUpVerifyRequest request) {
        return ResponseEntity.ok(service.verify(request));
    }
}
