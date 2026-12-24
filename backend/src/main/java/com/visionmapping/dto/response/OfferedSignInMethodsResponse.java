package com.visionmapping.dto.response;

/**
 * V24 (SA-FR-03): which sign-in methods the Sign In, Sign Up and invitation pages offer.
 *
 * @param biometric V91 (FR-91-25, FR-91-26): OFF, ADMINS or EVERYONE
 */
public record OfferedSignInMethodsResponse(boolean password, boolean google, String biometric) {

    /** The V24 fields only: biometric sign-in is not offered. */
    public OfferedSignInMethodsResponse(boolean password, boolean google) {
        this(password, google, "OFF");
    }
}
