package com.visionmapping.exception;

import java.io.Serial;

/**
 * V46 (FR-46-06, FR-46-20): "Done, next stage" was refused because items are
 * still left in the stage. Answered like any broken rule (HTTP 400); the
 * service counts it on the review, so it must not roll the count back.
 */
public class StageIncompleteException extends BusinessRuleException {

    @Serial
    private static final long serialVersionUID = 1L;

    public StageIncompleteException(String message) {
        super(message);
    }
}
