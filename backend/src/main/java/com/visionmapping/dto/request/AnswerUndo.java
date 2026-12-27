package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.RequestAnswer;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * V106 (FR-106-06): what the message, the person on the obstacle and the partner were before an answer; sent
 * back as it is to undo. Ids are null where nothing was there to change.
 */
public record AnswerUndo(
        @NotNull RequestAnswer answer,
        @Positive Long messageId,
        CommunicationStatus messageStatus,
        @Size(max = 2000) String result,
        LocalDate followUpDate,
        boolean noFollowUp,
        @Positive Long obstacleId,
        @Positive Long helperId,
        HelpStatus helpStatus,
        LocalDate askedOn,
        LocalDate linkFollowUpDate,
        @Size(max = 500) String linkNote,
        @Positive Long partnerId,
        PartnerStatus partnerStatus
) {
}
