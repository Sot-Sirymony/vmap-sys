package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V91 (FR-91-37): why an admin removes all of a person's fingerprint or face devices; kept in the security log. */
public record BiometricRemoveRequest(@NotBlank @Size(max = 300) String reason) {
}
