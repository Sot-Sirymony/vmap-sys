package com.visionmapping.entity.enums;

/**
 * V98 (FR-98-19): what Search can find, in the order the window shows it.
 * Private reflections (journals, Daily Log, logs, assessments) are left out on
 * purpose (BR-98-3).
 */
public enum SearchKind {
    VISION_AREA,
    DREAM,
    GOAL,
    STEP,
    TASK,
    OBSTACLE,
    PARTNER,
    RESOURCE,
    MESSAGE
}
