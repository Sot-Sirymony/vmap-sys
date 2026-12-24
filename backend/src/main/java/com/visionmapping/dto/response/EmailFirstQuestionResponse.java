package com.visionmapping.dto.response;

import java.time.Instant;

/**
 * V93 (FR-93-35): the first email sign-in of an account whose address was never
 * proven, and which has a password but no authenticator app. No session exists
 * yet; the account opens only after the owner answers (FR-93-37). {@code status}
 * is always "EMAIL_FIRST_QUESTION".
 *
 * @param questionToken the key for the answer, valid for 10 minutes and once
 * @param email         the account's address, masked
 * @param rememberMe    what the person chose when asking for the email, so the browser keeps the session the same way
 * @param returnPath    where to go after signing in (a path inside VMS)
 */
public record EmailFirstQuestionResponse(String status, String questionToken, String email, Instant expiresAt,
                                         boolean rememberMe, String returnPath)
        implements SignInAnswer {

    public static final String STATUS = "EMAIL_FIRST_QUESTION";
}
