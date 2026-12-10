package com.visionmapping.entity.enums;

/** V42 (D-42-1): what a follow-up action acts on. */
public enum FollowUpSourceType {
    OBSTACLE,
    /** A helper on an obstacle: source id is the helper, parent id the obstacle. */
    OBSTACLE_HELPER,
    PARTNER,
    MESSAGE
}
