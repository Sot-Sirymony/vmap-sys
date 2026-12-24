package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** V91 (FR-91-19, FR-91-20): a new device, with the name the person gave it (1 to 60 characters). */
public record BiometricDeviceAddRequest(
        @NotBlank @Size(max = 60) String name,
        @NotNull @Valid PasskeyCredentialRequest credential) {
}
