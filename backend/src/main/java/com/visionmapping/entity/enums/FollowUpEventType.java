package com.visionmapping.entity.enums;

/** V44 (NFR-07): what happened to a follow-up action. */
public enum FollowUpEventType {
    CREATED,
    UNDONE,
    /** "Is it resolved?" — Yes. */
    RESOLVED,
    /** "Is it resolved?" — Not yet (asked again in three days). */
    NOT_YET,
    /** "Is it resolved?" — Add next action. */
    ADD_NEXT
}
