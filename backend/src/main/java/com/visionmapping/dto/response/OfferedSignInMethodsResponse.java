package com.visionmapping.dto.response;

/**
 * V24 (SA-FR-03): which sign-in methods the Sign In, Sign Up and invitation pages offer.
 *
 * @param email V93 (FR-93-15): {@code OFF}, {@code ADMINS} (switch 1 only) or {@code EVERYONE} (both switches)
 */
public record OfferedSignInMethodsResponse(boolean password, boolean google, String email) {

    /** The V24 methods, with email sign-in off. */
    public OfferedSignInMethodsResponse(boolean password, boolean google) {
        this(password, google, "OFF");
    }
}
