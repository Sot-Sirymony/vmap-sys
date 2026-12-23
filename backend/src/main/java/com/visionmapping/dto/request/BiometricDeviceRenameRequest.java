package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V91 (FR-91-21): a device's new name, 1 to 60 characters. */
public record BiometricDeviceRenameRequest(@NotBlank @Size(max = 60) String name) {
}
