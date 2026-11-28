package com.visionmapping.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

/** V38 (D-38-1): what a helper is. Person and Organization may link to a partner (D-38-2). */
public enum HelperKind {
    PERSON,
    ORGANIZATION,
    BOOK,
    COURSE,
    TOOL,
    PROCESS,
    RULE,
    ACCESS,
    FUNDING,
    OTHER;

    /** Accepts "Person", "person" or "PERSON"; an empty value becomes null so {@code @NotNull} reports it. */
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static HelperKind fromLabel(String label) {
        return EnumLabels.parseOrNull(HelperKind.class, label);
    }

    /** D-38-2: the kinds that can be a partner. */
    public boolean canBePartner() {
        return this == PERSON || this == ORGANIZATION;
    }
}
