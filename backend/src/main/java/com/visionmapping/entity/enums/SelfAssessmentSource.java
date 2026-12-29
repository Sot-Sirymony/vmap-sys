package com.visionmapping.entity.enums;

/** FR-80: where an item came from. Suggestions are only saved once the user confirms them. */
public enum SelfAssessmentSource {
    MANUAL,
    WORK_STYLE,
    SIX_CHAIN,
    /** V134 (FR-134-18): accepted from the comparison of the dream with My situation. */
    CURRENT_SITUATION
}
