package com.visionmapping.entity.enums;

/** V82 (FR-82-03, D-82-3): where a limit comes from. PHYSICS and LAW_OR_SAFETY are real limits; the rest can often move. */
public enum LimitSource {
    PHYSICS,
    LAW_OR_SAFETY,
    /** Someone's requirement: a person must be named (as V45). */
    PERSON,
    SUPPLIER_OR_MARKET,
    HABIT,
    NOT_SURE
}
