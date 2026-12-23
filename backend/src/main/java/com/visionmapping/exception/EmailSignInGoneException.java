package com.visionmapping.exception;

import java.io.Serial;

/** V93 (FR-93-30): a sign-in link that was used, replaced, cancelled, is old or wrong. Answered 410. */
public class EmailSignInGoneException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String LINK_GONE = "This link no longer works. Ask for a new one.";

    public EmailSignInGoneException() {
        super(LINK_GONE);
    }
}
