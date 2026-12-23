package com.visionmapping.dto.response;

/**
 * V93 (FR-93-21): the same answer for every address, whether it has an account or may use email sign-in.
 */
public record EmailSignInStartResponse(String message, long expiresInSeconds, long resendAfterSeconds) {
}
