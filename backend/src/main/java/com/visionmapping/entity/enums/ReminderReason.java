package com.visionmapping.entity.enums;

/** V118 (FR-118-18, FR-118-19): why a reminder was not sent on a channel. */
public enum ReminderReason {
    NOTHING_TO_SAY,
    NO_MAIL_SERVER,
    MAIL_NOT_TAKEN,
    NO_DEVICE,
    DEVICE_STOPPED,
    DEVICE_NOT_REACHED
}
