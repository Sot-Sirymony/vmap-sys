package com.visionmapping.dto.response;

/**
 * V24 (SA-FR-03): which sign-in methods the Sign In, Sign Up and invitation pages offer.
 *
 * @param biometric V91 (FR-91-25, FR-91-26): OFF, ADMINS or EVERYONE
 * @param email V93 (FR-93-15): {@code OFF}, {@code ADMINS} (switch 1 only) or {@code EVERYONE} (both switches)
 * @param passwordResetMinutes V114 (FR-114-21): how long a reset link works
 */
public record OfferedSignInMethodsResponse(boolean password, boolean google, String biometric, String email, long passwordResetMinutes) {

    /** The V24 fields only: biometric and email sign-in are not offered. */
    public OfferedSignInMethodsResponse(boolean password, boolean google) {
        this(password, google, "OFF", "OFF", 30);
    }
}
