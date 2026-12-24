package com.visionmapping.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/** V93 (FR-93-22, FR-93-27): the 8-digit code, typed in the browser that asked for it. */
public record EmailSignInCodeRequest(
        @NotBlank @Email @Size(max = 180) String email,
        @NotBlank @Size(max = 20) String code,
        @NotBlank @Size(min = 16, max = 100) @Pattern(regexp = "[A-Za-z0-9_-]+") String browserId,
        @Nullable @Size(max = 100) String deviceToken) {
}
