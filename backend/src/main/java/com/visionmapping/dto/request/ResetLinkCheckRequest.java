package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V114 (FR-114-20): asks whether a reset link still works. Sent in a body so the token stays out of URLs and logs. */
public record ResetLinkCheckRequest(@NotBlank @Size(max = 100) String token) {
}
