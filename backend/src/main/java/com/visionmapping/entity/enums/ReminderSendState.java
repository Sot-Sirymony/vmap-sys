package com.visionmapping.entity.enums;

/** V87 (FR-87-09): CLAIMED is being sent and is never picked up again, so a crash can lose a reminder but not repeat it. */
public enum ReminderSendState {
    CLAIMED,
    SENT,
    FAILED,
    /** There was nowhere to send it: no mail server or no device. */
    SKIPPED
}
