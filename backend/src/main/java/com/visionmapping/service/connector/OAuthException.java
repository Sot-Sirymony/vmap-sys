package com.visionmapping.service.connector;

import org.springframework.http.HttpStatus;

/**
 * V72: an OAuth error, answered in the OAuth shape
 * ({@code {"error": ..., "error_description": ...}}) rather than as a problem
 * detail, because the caller is an OAuth client such as Claude.
 */
public class OAuthException extends RuntimeException {

    @java.io.Serial
    private static final long serialVersionUID = 1L;

    private final String error;
    private final HttpStatus status;

    public OAuthException(String error, String description) {
        this(error, description, HttpStatus.BAD_REQUEST);
    }

    public OAuthException(String error, String description, HttpStatus status) {
        super(description);
        this.error = error;
        this.status = status;
    }

    public String error() {
        return error;
    }

    public HttpStatus status() {
        return status;
    }

    public static OAuthException invalidClient() {
        return new OAuthException("invalid_client", "The app could not be identified.", HttpStatus.UNAUTHORIZED);
    }

    public static OAuthException invalidGrant(String description) {
        return new OAuthException("invalid_grant", description);
    }
}
