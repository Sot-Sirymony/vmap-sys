package com.visionmapping.entity.enums;

/**
 * BRD 27: the state of a Streamline review. V46 (FR-46-04): CANCELLED is a
 * review started by mistake and closed before anything changed; it is kept but
 * left out of lists and counts.
 */
public enum StreamlineStatus {
    OPEN, COMPLETED, ABANDONED, CANCELLED
}
