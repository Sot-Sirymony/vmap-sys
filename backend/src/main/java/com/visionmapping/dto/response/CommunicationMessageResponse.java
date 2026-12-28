package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.CommunicationStatus;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Builder;

@Builder
public record CommunicationMessageResponse(
        Long id,
        Long partnerId,
        Long relatedDreamId,
        Long relatedGoalId,
        Long relatedTaskId,
        // V38.12: the obstacle and helper it was written for, or null.
        Long relatedObstacleId,
        Long relatedHelperId,
        String audience,
        String purpose,
        String subject,
        String hook,
        String problem,
        String request,
        String benefitToPartner,
        String wordPicture,
        String expectedOutcome,
        String objectionsAndAnswers,
        String socialProof,
        String valueComparison,
        String callToAction,
        String messageBody,
        CommunicationStatus status,
        LocalDate followUpDate,
        // V48 (FR-48-03, FR-48-13): the day it was sent, and the message it follows up.
        LocalDate sentOn,
        Long replyToMessageId,
        boolean archived,
        // V38.10: the task or step made to act on it, or null.
        ObstacleHelperLinkResponse.Action action,
        Instant createdAt,
        Instant updatedAt,
        // V66 (D-66-15).
        String theirLoss,
        String myProof,
        String result,
        // V69 (DC-FR-06).
        String nextStep,
        // V106 (FR-106-16): "No follow-up" was chosen.
        boolean noFollowUp
) {
}
