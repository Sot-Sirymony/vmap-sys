package com.visionmapping.entity.enums;

/**
 * V45 (BRD 45 BR-45-01, FR-45-01): where a Streamline review was started from.
 * Reviews started before V45 have none ("Not recorded").
 */
public enum StreamlineOrigin {
    /** The Streamline action on a goal or step (Goals, Steps, Vision Map). */
    PLAN,
    /** A rule candidate card; the rule is kept as the origin rule. */
    RULE,
    /** An AI pick (V30 D-30-4). */
    AI_PICK,
    /** The weekly nudge (V32 D-32-11). */
    NUDGE,
    /** The monthly review's Streamline question. */
    MONTHLY_REVIEW,
    /** Anything else, for example a call from outside the app. */
    OTHER
}
