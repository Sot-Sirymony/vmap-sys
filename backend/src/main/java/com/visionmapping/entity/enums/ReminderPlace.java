package com.visionmapping.entity.enums;

/** V87 (FR-87-20): where a person's reminders go. */
public enum ReminderPlace {
    EMAIL,
    DEVICE,
    BOTH;

    public boolean email() {
        return this != DEVICE;
    }

    public boolean device() {
        return this != EMAIL;
    }
}
