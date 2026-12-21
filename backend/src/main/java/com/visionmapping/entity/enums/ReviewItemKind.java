package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/** V81 (FR-81-03): what a review's top-three item points at. */
public enum ReviewItemKind {
    TASK, STEP;

    /** Reads a value from a request body, ignoring case; an unknown value is refused with HTTP 400. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static ReviewItemKind fromLabel(String label) {
        return EnumLabels.parseOrNull(ReviewItemKind.class, label);
    }
}
