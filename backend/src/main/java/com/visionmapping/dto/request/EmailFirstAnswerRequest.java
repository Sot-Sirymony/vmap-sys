package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * V93 (FR-93-35, FR-93-36): the owner's answer to "Did you create the password of this account?".
 *
 * @param keepPassword true for "Yes, keep it"; false for "No, remove it", which needs a new password
 * @param newPassword  with "No, remove it": the password that replaces the stranger's (BO-93-2)
 */
public record EmailFirstAnswerRequest(
        @NotBlank @Size(max = 100) String questionToken,
        @NotNull Boolean keepPassword,
        @Nullable @Size(max = 100) String newPassword,
        @Nullable @Size(max = 100) String deviceToken) {
}
