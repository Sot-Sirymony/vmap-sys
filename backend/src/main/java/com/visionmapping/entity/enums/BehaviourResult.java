package com.visionmapping.entity.enums;

/**
 * V92 (FR-92-27, FR-92-29, FR-92-31): the result of one block. LEARNING until
 * the profile is ready; no data, too little data or an error is never UNUSUAL.
 */
public enum BehaviourResult {
    LEARNING,
    USUAL,
    UNSURE,
    UNUSUAL
}
