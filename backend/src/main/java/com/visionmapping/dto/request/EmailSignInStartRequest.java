package com.visionmapping.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * V93 (FR-93-21): "Email me a sign-in link".
 *
 * @param browserId a random key this browser keeps; the code works only where it was asked for (FR-93-27)
 * @param returnPath where to go after signing in (FR-93-29); anything that is not a path inside VMS is ignored
 * @param language   "km" for the Khmer email; otherwise the account's own language, or English
 */
public record EmailSignInStartRequest(
        @NotBlank @Email @Size(max = 180) String email,
        boolean rememberMe,
        @Nullable @Size(max = 500) String returnPath,
        @NotBlank @Size(min = 16, max = 100) @Pattern(regexp = "[A-Za-z0-9_-]+") String browserId,
        @Nullable @Size(max = 5) String language) {
}
