package com.visionmapping.dto.request;

import java.time.LocalDate;

/** V48 (FR-48-12): "I sent it", with the follow-up date (3 days from today when empty). */
public record MessageSentRequest(LocalDate followUpDate) {
}
