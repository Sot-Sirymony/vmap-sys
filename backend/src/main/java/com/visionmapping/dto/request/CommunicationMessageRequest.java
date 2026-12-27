package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.CommunicationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CommunicationMessageRequest(
        Long partnerId,
        Long relatedDreamId,
        Long relatedGoalId,
        Long relatedTaskId,
        @Size(max = 180) String audience,
        @Size(max = 500) String purpose,
        @Size(max = 220) String subject,
        @Size(max = 1000) String hook,
        @Size(max = 2000) String problem,
        @Size(max = 2000) String request,
        @Size(max = 2000) String benefitToPartner,
        @Size(max = 2000) String wordPicture,
        @Size(max = 2000) String expectedOutcome,
        @Size(max = 2000) String objectionsAndAnswers,
        @Size(max = 2000) String socialProof,
        @Size(max = 2000) String valueComparison,
        @Size(max = 2000) String callToAction,
        @Size(max = 6000) String messageBody,
        @NotNull CommunicationStatus status,
        LocalDate followUpDate,
        // V38.12: the obstacle and helper a message from "Write a message" was written for; both optional.
        Long relatedObstacleId,
        Long relatedHelperId,
        // V66 (D-66-15): left out keeps what is saved; blank clears.
        @Size(max = 2000) String theirLoss,
        @Size(max = 2000) String myProof,
        @Size(max = 2000) String result,
        // V69 (DC-FR-06): if they say yes, what happens next; left out keeps what is saved, blank clears.
        @Size(max = 1000) String nextStep,
        // V106 (FR-106-16): true for "No follow-up"; left out keeps what is saved.
        Boolean noFollowUp
) {
    /** The request before V106, with "No follow-up" left out. */
    public CommunicationMessageRequest(Long partnerId, Long relatedDreamId, Long relatedGoalId, Long relatedTaskId, String audience, String purpose, String subject, String hook, String problem, String request, String benefitToPartner, String wordPicture, String expectedOutcome, String objectionsAndAnswers, String socialProof, String valueComparison, String callToAction, String messageBody, CommunicationStatus status, LocalDate followUpDate, Long relatedObstacleId, Long relatedHelperId, String theirLoss, String myProof, String result, String nextStep) {
        this(partnerId, relatedDreamId, relatedGoalId, relatedTaskId, audience, purpose, subject, hook, problem, request, benefitToPartner, wordPicture, expectedOutcome, objectionsAndAnswers, socialProof, valueComparison, callToAction, messageBody, status, followUpDate, relatedObstacleId, relatedHelperId, theirLoss, myProof, result, nextStep, null);
    }

    /** The request before V66, with the V66 fields left out. */
    public CommunicationMessageRequest(Long partnerId, Long relatedDreamId, Long relatedGoalId, Long relatedTaskId, String audience, String purpose, String subject, String hook, String problem, String request, String benefitToPartner, String wordPicture, String expectedOutcome, String objectionsAndAnswers, String socialProof, String valueComparison, String callToAction, String messageBody, CommunicationStatus status, LocalDate followUpDate, Long relatedObstacleId, Long relatedHelperId) {
        this(partnerId, relatedDreamId, relatedGoalId, relatedTaskId, audience, purpose, subject, hook, problem, request, benefitToPartner, wordPicture, expectedOutcome, objectionsAndAnswers, socialProof, valueComparison, callToAction, messageBody, status, followUpDate, relatedObstacleId, relatedHelperId, null, null, null, null, null);
    }

    /** The request before V69, with The next step left out. */
    public CommunicationMessageRequest(Long partnerId, Long relatedDreamId, Long relatedGoalId, Long relatedTaskId, String audience, String purpose, String subject, String hook, String problem, String request, String benefitToPartner, String wordPicture, String expectedOutcome, String objectionsAndAnswers, String socialProof, String valueComparison, String callToAction, String messageBody, CommunicationStatus status, LocalDate followUpDate, Long relatedObstacleId, Long relatedHelperId, String theirLoss, String myProof, String result) {
        this(partnerId, relatedDreamId, relatedGoalId, relatedTaskId, audience, purpose, subject, hook, problem, request, benefitToPartner, wordPicture, expectedOutcome, objectionsAndAnswers, socialProof, valueComparison, callToAction, messageBody, status, followUpDate, relatedObstacleId, relatedHelperId, theirLoss, myProof, result, null, null);
    }
}
