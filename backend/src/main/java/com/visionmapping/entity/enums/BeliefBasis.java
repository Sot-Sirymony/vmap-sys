package com.visionmapping.entity.enums;

/** V82 (FR-82-03, D-82-3): why a belief about a goal is held. Only CHECKED beliefs may limit the plan. */
public enum BeliefBasis {
    /** Something the user can check: a measurement, a material, a law of nature. */
    CHECKED,
    /** True only because others do it, or because it has always been done that way. */
    INHERITED,
    NOT_SURE
}
