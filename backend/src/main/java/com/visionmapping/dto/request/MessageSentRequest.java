package com.visionmapping.dto.request;

import java.time.LocalDate;

/**
 * V48 (FR-48-12): "I sent it", with the follow-up date (7 days from today when empty, V106 D-106-4).
 * {@code noFollowUp} true means no reminder.
 */
public record MessageSentRequest(LocalDate followUpDate, Boolean noFollowUp) {

    public MessageSentRequest(LocalDate followUpDate) {
        this(followUpDate, null);
    }
}
