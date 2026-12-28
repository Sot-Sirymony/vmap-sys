package com.visionmapping.entity.enums;

/** V87: which reminder a send was. TURNED_OFF marks the day a person turned reminders off (FR-87-32); LESS and PAUSED mark a smaller choice (V118). */
public enum ReminderKind {
    MORNING,
    EVENING,
    RETURN,
    TURNED_OFF,
    LESS,
    PAUSED
}
