package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.AiConsentAction;
import com.visionmapping.entity.enums.AiMessageRole;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import lombok.Builder;

/**
 * Everything a participant can download about themselves (GET
 * /api/account/export). The password hash and share-token hashes are never
 * part of it; archived records are.
 *
 * <p>Typed records instead of {@code Map<String, Object>} (BRD 13 EJ-FR-12,
 * Effective Java Item 62). The field order is the JSON order, so it must not
 * change: {@code AccountExportShapeTests} guards it. Built through the
 * builder because it has many fields (Item 2).
 */
@Builder
public record AccountExportResponse(
        Account account,
        List<CoachCommentResponse> coachComments,
        List<VisionAreaResponse> visionAreas,
        List<DreamResponse> dreams,
        List<GoalResponse> goals,
        List<VisionStepResponse> steps,
        List<TaskItemResponse> tasks,
        List<PartnerResponse> partners,
        List<CommunicationMessageResponse> communicationMessages,
        List<ReviewResponse> reviews,
        List<ObstacleResponse> obstacles,
        List<ProgressLogResponse> progressLogs,
        List<GratitudeEntryResponse> gratitudeEntries,
        List<FearEntryResponse> fearEntries,
        List<AttitudeCheckInResponse> attitudeCheckIns,
        List<Habit> habits,
        List<Assessment> assessments,
        List<ModuleCompletion> moduleCompletions,
        List<Milestone> milestones,
        List<IdealPartnerProfileResponse> idealPartnerProfiles,
        List<IssueReportResponse> issueReports,
        List<GoalSynergyLink> goalSynergyLinks,
        List<AiConsentEvent> aiConsentEvents,
        List<AiMessage> aiMessages,
        List<PlanShare> planShares,
        List<SelfAssessmentItemResponse> selfAssessmentItems,
        List<SelfAssessmentSnapshot> selfAssessmentSnapshots,
        // V14 (GA-FR-32): provider, email and link date of each linked sign-in, never the provider's user ID.
        List<SignInMethodsResponse.LinkedAccount> linkedAccounts,
        // V21 (TF-FR-41): status and remembered devices; never the secret, a code or a token.
        TwoFactor twoFactor,
        // V34 (IB-FR-12): inner blockers and their weekly answers.
        List<InnerBlockerResponse> innerBlockers,
        List<InnerBlockerCheckinResponse> innerBlockerCheckins,
        // V38: every helper, archived ones included; the links are on each obstacle.
        List<HelperResponse> helpers,
        // V66 (GS-NFR-07): the personal growth records.
        GrowthResponses.GrowthExport growth,
        // V92 (FR-92-26): the behaviour check: consent history, states, dates and the profile numbers.
        BehaviourExport behaviourCheck,
        // V134 (NFR-134-07): what the person has today.
        CurrentSituationResponse currentSituation,
        // V134 (NFR-134-07): the kept resume and cover letter, with their content.
        List<SituationFileResponse> situationFiles,
        // V134 (NFR-134-07): what steps cost, and the money for each dream.
        List<StepCostResponse> stepCosts,
        List<DreamMoney> dreamMoney,
        // V138 (FR-138-05): the person's own comments on dreams, goals and steps.
        List<PlanCommentResponse> planComments
) {

    public record DreamMoney(Long dreamId, com.visionmapping.entity.enums.Currency currency, java.math.@org.jspecify.annotations.Nullable BigDecimal moneyLeft,
                             java.math.@org.jspecify.annotations.Nullable BigDecimal moneyMonthly,
                             java.time.@org.jspecify.annotations.Nullable LocalDate givenOn) {
    }

    /** V21 (TF-FR-41). */
    public record TwoFactor(boolean enabled, @org.jspecify.annotations.Nullable String method,
                            java.time.@org.jspecify.annotations.Nullable Instant enabledAt, long recoveryCodesLeft,
                            List<TrustedDevice> trustedDevices) {
        public TwoFactor {
            trustedDevices = Copies.list(trustedDevices);
        }
    }

    /** V21 (TF-FR-41): a remembered browser, by its label and dates. */
    public record TrustedDevice(String label, java.time.Instant createdAt, java.time.Instant lastUsedAt) {
    }


    public AccountExportResponse {
        coachComments = Copies.list(coachComments);
        visionAreas = Copies.list(visionAreas);
        dreams = Copies.list(dreams);
        goals = Copies.list(goals);
        steps = Copies.list(steps);
        tasks = Copies.list(tasks);
        partners = Copies.list(partners);
        communicationMessages = Copies.list(communicationMessages);
        reviews = Copies.list(reviews);
        obstacles = Copies.list(obstacles);
        progressLogs = Copies.list(progressLogs);
        gratitudeEntries = Copies.list(gratitudeEntries);
        fearEntries = Copies.list(fearEntries);
        attitudeCheckIns = Copies.list(attitudeCheckIns);
        habits = Copies.list(habits);
        assessments = Copies.list(assessments);
        moduleCompletions = Copies.list(moduleCompletions);
        milestones = Copies.list(milestones);
        idealPartnerProfiles = Copies.list(idealPartnerProfiles);
        issueReports = Copies.list(issueReports);
        goalSynergyLinks = Copies.list(goalSynergyLinks);
        aiConsentEvents = Copies.list(aiConsentEvents);
        aiMessages = Copies.list(aiMessages);
        planShares = Copies.list(planShares);
        selfAssessmentItems = Copies.list(selfAssessmentItems);
        selfAssessmentSnapshots = Copies.list(selfAssessmentSnapshots);
        linkedAccounts = Copies.list(linkedAccounts);
        situationFiles = Copies.list(situationFiles);
        stepCosts = Copies.list(stepCosts);
        dreamMoney = Copies.list(dreamMoney);
        planComments = Copies.list(planComments);
        innerBlockers = Copies.list(innerBlockers);
        innerBlockerCheckins = Copies.list(innerBlockerCheckins);
        helpers = Copies.list(helpers);
    }


    public record Account(String fullName, String email, String reminderEmail, Instant aiConsentAt, String cohort,
                          boolean shareJournalsWithCoach, Instant createdAt) {
    }

    public record Habit(String name, boolean archived, List<LocalDate> checkedDates) {
        public Habit {
            checkedDates = Copies.list(checkedDates);
        }
    }

    /** The six chain scores, named as the export has always named them. */
    /** V17: knowledge and resources are set on takes before V17 only; priorities and persistence from V17 on. */
    public record Assessment(LocalDate takenOn, int settling, int fear, int criticism, int vision, Integer knowledge,
                             Integer resources, Integer priorities, Integer persistence) {
    }

    public record ModuleCompletion(Integer moduleNumber, Instant completedAt, String rowsJson, Integer coachRating,
                                   String coachFeedback, Instant coachRatedAt,
                                   // V66 and V68 (GM-FR-01, GM-NFR-04): when the action step was ticked, and its note.
                                   Instant actionDoneAt, String actionNote) {
    }

    public record Milestone(Long dreamId, String title, LocalDate achievedOn, String note, boolean archived) {
    }

    public record GoalSynergyLink(Long goalId, Long relatedGoalId, String note) {
    }

    /** AI-NFR-03: the consent record. */
    public record AiConsentEvent(AiConsentAction action, Instant at) {
    }

    /** AI-FR-25: Dream Coach history. */
    public record AiMessage(Long conversationId, String conversationTitle, AiMessageRole role, String content,
                            Instant createdAt) {
    }

    /** The token hash is left out: it is a credential, not the user's content. */
    public record PlanShare(Long dreamId, Long partnerId, String message, Instant createdAt, Instant expiresAt,
                            Instant revokedAt, int viewCount) {
    }

    /** V8.1 FR-84: one saved copy of a Strengths and Gaps profile; itemsJson is the items as they were saved. */
    public record SelfAssessmentSnapshot(Long dreamId, LocalDate takenOn, String itemsJson) {
    }
}
