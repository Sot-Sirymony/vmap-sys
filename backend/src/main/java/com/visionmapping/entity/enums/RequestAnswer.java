package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/** V106 (FR-106-02): what the other person answered to a request for help. */
public enum RequestAnswer {
    WILL_HELP,
    NOT_NOW,
    CANNOT_HELP;

    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static RequestAnswer fromLabel(String label) {
        return EnumLabels.parseOrNull(RequestAnswer.class, label);
    }
}
