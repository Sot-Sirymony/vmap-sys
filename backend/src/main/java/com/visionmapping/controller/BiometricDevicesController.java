package com.visionmapping.controller;

import com.visionmapping.dto.request.BiometricDeviceAddRequest;
import com.visionmapping.dto.request.BiometricDeviceRenameRequest;
import com.visionmapping.dto.response.BiometricDevicesResponse;
import com.visionmapping.dto.response.PasskeyCreationOptionsResponse;
import com.visionmapping.service.passkey.PasskeyRegistrationService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.RequiresStepUp;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V91 (BRD 91.0.0, FR-91-17 to FR-91-23): the signed-in person's own fingerprint or face devices. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/account/biometric-devices", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Biometric devices", description = "Fingerprint or face sign-in devices (passkeys) of the signed-in person")
public class BiometricDevicesController {

    private final PasskeyRegistrationService service;

    @Operation(summary = "List my fingerprint or face devices")
    @GetMapping
    public ResponseEntity<BiometricDevicesResponse> list() {
        return ResponseEntity.ok(service.list());
    }

    @Operation(summary = "Start adding this device (needs a fresh 'Verify it is you' code)")
    @PostMapping("/options")
    @RequiresStepUp
    public ResponseEntity<PasskeyCreationOptionsResponse> options() {
        return ResponseEntity.ok(service.options());
    }

    @Operation(summary = "Finish adding this device with its answer")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<BiometricDevicesResponse> add(@Valid @RequestBody BiometricDeviceAddRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.add(request));
    }

    @Operation(summary = "Rename a device")
    @PatchMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<BiometricDevicesResponse> rename(@PathVariable @Positive Long id,
                                                           @Valid @RequestBody BiometricDeviceRenameRequest request) {
        return ResponseEntity.ok(service.rename(id, request.name()));
    }

    @Operation(summary = "Remove a device (needs a fresh 'Verify it is you' code)")
    @DeleteMapping("/{id}")
    @RequiresStepUp
    public ResponseEntity<BiometricDevicesResponse> remove(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.remove(id));
    }
}
