package com.visionmapping.dto.request;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * V80 (FR-80-15 to FR-80-17, D-80-3): asks one person for help with an obstacle. Give {@code helperId} (a helper,
 * on the obstacle or not) or {@code personName} (found among the partners by name, else added). {@code markSent}
 * true records it as sent with the follow-up date (7 days from today when empty); false keeps it as a draft.
 */
public record AskForHelpRequest(
        @Positive Long helperId,
        @Size(max = 180) String personName,
        @Size(max = 220) String subject,
        // Checked in the service, after the obstacle is found, so another user's obstacle answers 404 first.
        @Size(max = 6000) String messageBody,
        LocalDate followUpDate,
        boolean markSent
) {
}
