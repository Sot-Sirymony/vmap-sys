package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/**
 * V81 (FR-81-05): a monthly review's decision on one dream. Pause sets the dream
 * to Paused when the review is finished; Keep and Revise change nothing on the dream.
 */
public enum DreamDecision {
    KEEP, REVISE, PAUSE;

    /** Reads a value from a request body, ignoring case; an unknown value is refused with HTTP 400. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static DreamDecision fromLabel(String label) {
        return EnumLabels.parseOrNull(DreamDecision.class, label);
    }
}
