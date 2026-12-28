package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/** V38 (D-38-3): how far one helper has got with one obstacle. Never gates the obstacle's status (BR-38-5). */
public enum HelpStatus {
    TO_ASK,
    ASKED,
    HELPING,
    DONE,
    /** V106 (D-106-3): they cannot help with this obstacle; the name stays, so they are not asked again. */
    CANNOT_HELP;

    /** Accepts "To Ask", "to-ask" or "TO_ASK"; an empty value becomes null. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static HelpStatus fromLabel(String label) {
        return EnumLabels.parseOrNull(HelpStatus.class, label);
    }
}
