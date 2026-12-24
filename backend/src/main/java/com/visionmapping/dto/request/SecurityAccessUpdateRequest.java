package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * V24 (SA-FR-05): the new sign-in method settings.
 *
 * @param twoFactorScope PRIVILEGED or EVERYONE; empty keeps the current scope
 * @param biometricSignIn V91 switch 1; empty keeps it as it is, so an older open page cannot turn it off
 * @param biometricForUsers V91 switch 2; empty keeps it as it is
 * @param emailSignIn    V93 (FR-93-01): switch 1 of email sign-in; empty keeps it
 * @param emailForUsers  V93 (FR-93-02): switch 2 of email sign-in; empty keeps it
 */
public record SecurityAccessUpdateRequest(
        @NotNull Boolean passwordSignIn,
        @NotNull Boolean googleSignIn,
        @Nullable @Pattern(regexp = "PRIVILEGED|EVERYONE") String twoFactorScope,
        @NotBlank @Size(min = 10, max = 300) String reason,
        @Nullable Boolean biometricSignIn,
        @Nullable Boolean biometricForUsers,
        @Nullable Boolean emailSignIn,
        @Nullable Boolean emailForUsers) {

    /** The V24 fields only: the biometric (V91) and email (V93) switches stay as they are. */
    public SecurityAccessUpdateRequest(Boolean passwordSignIn, Boolean googleSignIn, @Nullable String twoFactorScope,
                                       String reason) {
        this(passwordSignIn, googleSignIn, twoFactorScope, reason, null, null, null, null);
    }
}
