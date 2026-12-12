package com.visionmapping.exception;

import java.io.Serial;

/**
 * V46 (FR-46-03): a Streamline review could not start because the goal or
 * step already has an open one. The answer carries that review's id, so the
 * page can offer "Continue review" instead of a dead end.
 */
public class StreamlineOpenException extends BusinessRuleException {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String CODE = "STREAMLINE_REVIEW_OPEN";

    private final long openReviewId;

    public StreamlineOpenException(String message, long openReviewId) {
        super(message);
        this.openReviewId = openReviewId;
    }

    public long getOpenReviewId() {
        return openReviewId;
    }
}
