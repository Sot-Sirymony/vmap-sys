package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

/** V48 (FR-48-12): Undo of "I sent it", echoing what the message, helper link and partner were before. */
public record SentUndoRequest(LocalDate followUpDate, @Positive Long obstacleId, @Positive Long helperId, HelpStatus helpStatus,
                              @Positive Long partnerId, PartnerStatus partnerStatus) {
}
