package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/** V38 (D-38-3): how far one helper has got with one obstacle. Never gates the obstacle's status (BR-38-5). */
public enum HelpStatus {
    TO_ASK,
    ASKED,
    HELPING,
    DONE;

    /** Accepts "To Ask", "to-ask" or "TO_ASK"; an empty value becomes null. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static HelpStatus fromLabel(String label) {
        return EnumLabels.parseOrNull(HelpStatus.class, label);
    }
}
