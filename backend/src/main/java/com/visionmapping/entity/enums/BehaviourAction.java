package com.visionmapping.entity.enums;

/**
 * V92 (FR-92-05, D-92-5, D-92-6): what happens when the behaviour check looks
 * unusual. RECORD is the first state; ASK waits for the phase 4 result.
 */
public enum BehaviourAction {
    /** Only record (test): a warning is counted and nothing is shown (FR-92-32). */
    RECORD,
    /** Ask to verify: "Is it still you?" with "Verify it's you" (FR-92-33). */
    ASK
}
