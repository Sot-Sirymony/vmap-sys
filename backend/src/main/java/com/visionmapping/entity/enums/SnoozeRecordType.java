package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/** V48 (FR-48-13): the kinds of row in Follow-ups due that can be snoozed. */
public enum SnoozeRecordType {
    MESSAGE,
    HELPER_LINK,
    PARTNER;

    /** Accepts "Helper link", "helper-link" or "HELPER_LINK"; an empty value becomes null. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static SnoozeRecordType fromLabel(String label) {
        return EnumLabels.parseOrNull(SnoozeRecordType.class, label);
    }
}
