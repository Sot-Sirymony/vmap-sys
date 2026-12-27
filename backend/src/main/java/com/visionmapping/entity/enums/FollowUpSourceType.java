package com.visionmapping.entity.enums;

/** V42 (D-42-1): what a follow-up action acts on. */
public enum FollowUpSourceType {
    OBSTACLE,
    /** A helper on an obstacle: source id is the helper, parent id the obstacle. */
    OBSTACLE_HELPER,
    PARTNER,
    MESSAGE,
    /** V44 (FR-21): an agreed point of a contact log; parent id is the contact log. */
    CONTACT_POINT,
    /** V108 (FR-108-02): a next action of a weekly or monthly review; the line is kept with the action. */
    REVIEW
}
