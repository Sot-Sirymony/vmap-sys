package com.visionmapping.mapper;

import com.visionmapping.dto.response.AttitudeCheckInResponse;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.FearEntryResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.GratitudeEntryResponse;
import com.visionmapping.dto.response.IdealPartnerProfileResponse;
import com.visionmapping.dto.response.IssueReportResponse;
import com.visionmapping.dto.response.ObstacleHelperLinkResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.dto.response.ProgressLogResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.dto.response.SelfAssessmentItemResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AttitudeCheckIn;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.FearEntry;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.GratitudeEntry;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.IdealPartnerProfile;
import com.visionmapping.entity.IssueReport;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.ProgressLog;
import com.visionmapping.entity.Review;
import com.visionmapping.entity.SelfAssessmentItem;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.service.support.ObstacleNextStep;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Turns entities into the API's response records, so controllers never expose
 * an entity (CLAUDE.md Backend Design Rules). Wide responses are built with their
 * builders; a guard-rail test checks that every field is set.
 */
@Component
public class VisionMappingMapper {

    /** V80 (FR-80-03): today, for an obstacle's next step. */
    private final java.time.Clock personClock;

    /** V106: absent in unit tests that make the mapper by hand; then only the helper links count. */
    private final com.visionmapping.service.support.@org.jspecify.annotations.Nullable WaitingRequests waitingRequests;

    /** For unit tests that build the mapper by hand: the system clock. */
    public VisionMappingMapper() {
        this(java.time.Clock.systemDefaultZone());
    }

    /** For unit tests that need their own clock. */
    public VisionMappingMapper(java.time.Clock personClock) {
        this.personClock = personClock;
        this.waitingRequests = null;
    }

    @org.springframework.beans.factory.annotation.Autowired
    public VisionMappingMapper(java.time.Clock personClock, com.visionmapping.service.support.WaitingRequests waitingRequests) {
        this.personClock = personClock;
        this.waitingRequests = waitingRequests;
    }

    /** V66 (D-66-5): the five partner stages shown over the stored statuses. */
    public static final class PartnerStage {
        private PartnerStage() {
        }

        @Nullable
        public static String of(com.visionmapping.entity.enums.PartnerStatus status) {
            if (status == null) {
                return null;
            }
            return switch (status) {
                case TO_CONTACT -> "IDENTIFIED";
                case CONTACTED -> "CONTACTED";
                case IN_TALKS, WAITING -> "IN_TALKS";
                case AGREED, ACTIVE, COMPLETED -> "AGREED";
                case DECLINED -> "DECLINED";
            };
        }
    }

    public VisionAreaResponse toResponse(VisionArea entity) {
        return new VisionAreaResponse(entity.getId(), entity.getCode(), entity.getName(), entity.getDescription(),
                entity.getVisionStatement(), entity.getPriority(), entity.getLetterRank(), entity.getStatus(),
                entity.getSortOrder(), entity.isArchived(), entity.getCreatedAt(), entity.getUpdatedAt(),
                entity.isHidden(), hiddenBy(entity));
    }

    /** V102.1: null when the record is in view. */
    private static com.visionmapping.dto.response.HiddenByResponse hiddenBy(com.visionmapping.entity.HideableEntity entity) {
        com.visionmapping.entity.HideableEntity by = entity.hiddenBy();
        return by == null ? null : new com.visionmapping.dto.response.HiddenByResponse(
                by.hideableKind(), by.getId(), by.getCode(), by.visibleName());
    }

    public DreamResponse toResponse(Dream entity) {
        return toResponse(entity, ScheduleOverrun.NONE);
    }

    // FR-51: overrun is computed by the caller (DreamService), which alone
    // holds the child-repository access needed to know it accurately.
    public DreamResponse toResponse(Dream entity, ScheduleOverrun scheduleOverrun) {
        return DreamResponse.builder()
                .id(entity.getId())
                .code(entity.getCode())
                .visionAreaId(entity.getVisionArea().getId())
                .title(entity.getTitle())
                .description(entity.getDescription())
                .whyImportant(entity.getWhyImportant())
                .successDefinition(entity.getSuccessDefinition())
                .dreamType(entity.getDreamType())
                .priority(entity.getPriority())
                .letterRank(entity.getLetterRank())
                .targetDate(entity.getTargetDate())
                .progressPercent(entity.getProgressPercent())
                .progressCustom(entity.isProgressCustom())
                .status(entity.getStatus())
                .moonshot(entity.isMoonshot())
                .moonshotVision(entity.getMoonshotVision())
                .imageUrl(entity.getImageUrl())
                .scheduleMode(entity.getScheduleMode())
                .scheduleOverrun(scheduleOverrun.overrun())
                .scheduleOverrunDetail(scheduleOverrun.detail())
                .decisionSkippedResearch(entity.getDecisionSkippedResearch())
                .decisionAssumedNoChange(entity.getDecisionAssumedNoChange())
                .decisionTrustedUnverifiedClaim(entity.getDecisionTrustedUnverifiedClaim())
                .decisionJudgedByAppearance(entity.getDecisionJudgedByAppearance())
                .decisionUnderTimePressure(entity.getDecisionUnderTimePressure())
                .decisionNoOutsideInput(entity.getDecisionNoOutsideInput())
                .decisionChasedEasyReward(entity.getDecisionChasedEasyReward())
                .decisionDismissedDisagreeingAdvice(entity.getDecisionDismissedDisagreeingAdvice())
                .decisionGateClearedAt(entity.getDecisionGateClearedAt())
                .commitmentSignedName(entity.getCommitmentSignedName())
                .commitmentStartDate(entity.getCommitmentStartDate())
                .commitmentFirstAction(entity.getCommitmentFirstAction())
                .committedAt(entity.getCommittedAt())
                .sortOrder(entity.getSortOrder())
                .archived(entity.isArchived())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .archiveReason(entity.getArchiveReason())
                .current(entity.isCurrent())
                .startDate(entity.getStartDate())
                .hidden(entity.isHidden())
                .hiddenBy(hiddenBy(entity))
                .build();
    }

    public GoalResponse toResponse(Goal entity) {
        return toResponse(entity, ScheduleOverrun.NONE);
    }

    // FR-51: overrun is computed by the caller (GoalService), same reasoning
    // as the Dream overload above.
    public GoalResponse toResponse(Goal entity, ScheduleOverrun scheduleOverrun) {
        return GoalResponse.builder()
                .id(entity.getId())
                .code(entity.getCode())
                .dreamId(entity.getDream().getId())
                .title(entity.getTitle())
                .description(entity.getDescription())
                .successCriteria(entity.getSuccessCriteria())
                .priority(entity.getPriority())
                .letterRank(entity.getLetterRank())
                .targetDate(entity.getTargetDate())
                .status(entity.getStatus())
                .progressPercent(entity.getProgressPercent())
                .manualProgressOverride(entity.isManualProgressOverride())
                .progressCustom(entity.isProgressCustom())
                .moonshot(entity.isMoonshot())
                .moonshotVision(entity.getMoonshotVision())
                .scheduleMode(entity.getScheduleMode())
                .scheduleOverrun(scheduleOverrun.overrun())
                .scheduleOverrunDetail(scheduleOverrun.detail())
                .sortOrder(entity.getSortOrder())
                .archived(entity.isArchived())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .archiveReason(entity.getArchiveReason())
                .visionAreaId(entity.getVisionArea() == null ? null : entity.getVisionArea().getId())
                .startDate(entity.getStartDate())
                .hidden(entity.isHidden())
                .hiddenBy(hiddenBy(entity))
                .build();
    }

    public VisionStepResponse toResponse(VisionStep entity) {
        return new VisionStepResponse(entity.getId(), entity.getCode(), entity.getGoal().getId(), entity.getTitle(),
                entity.getDescription(), entity.getOwner(), entity.getSequenceNumber(), entity.isComplex(), entity.getPriority(),
                entity.getTargetDate(), entity.getStatus(), entity.getProgressPercent(), entity.isManualProgressOverride(),
                entity.isArchived(), entity.getCreatedAt(), entity.getUpdatedAt(), entity.getResources(),
                entity.getOverdueReschedules(), entity.getEstimatedHours(), id(entity.getStartsAfter()),
                entity.getGapKind(), id(entity.getCoversStep()),
                entity.getCoversStep() == null ? null : entity.getCoversStep().getCode(),
                id(entity.getCoversObstacle()), id(entity.getCreatedPartner()), entity.getArchiveReason(),
                entity.isProgressCustom(), entity.getBackupPath(), entity.getSwitchTrigger(), entity.getActivePath(),
                entity.getPlannedWeek(), entity.getStartDate(), entity.isHidden(), hiddenBy(entity));
    }

    public TaskItemResponse toResponse(TaskItem entity) {
        return TaskItemResponse.builder()
                .id(entity.getId())
                .code(entity.getCode())
                .stepId(entity.getStep().getId())
                .title(entity.getTitle())
                .description(entity.getDescription())
                .owner(entity.getOwner())
                .priority(entity.getPriority())
                .letterRank(entity.getLetterRank())
                .startDate(entity.getStartDate())
                .dueDate(entity.getDueDate())
                .status(entity.getStatus())
                .progressPercent(entity.getProgressPercent())
                .estimatedHours(entity.getEstimatedHours())
                .actualHours(entity.getActualHours())
                .blockerReason(entity.getBlockerReason())
                .nextAction(entity.getNextAction())
                .energyDemand(entity.getEnergyDemand())
                .completedAt(entity.getCompletedAt())
                .sortOrder(entity.getSortOrder())
                .listOrder(entity.getListOrder())
                .archived(entity.isArchived())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .blockedCount(entity.getBlockedCount())
                .startedAt(entity.getStartedAt())
                .cycleTimeDays(entity.cycleTimeDays())
                .repeatRuleId(entity.getRepeatRuleId())
                .archiveReason(entity.getArchiveReason())
                .plannedWeek(entity.getPlannedWeek())
                .hidden(entity.isHidden())
                .hiddenBy(hiddenBy(entity))
                .build();
    }

    public PartnerResponse toResponse(Partner entity) {
        return PartnerResponse.builder()
                .id(entity.getId())
                .code(entity.getCode())
                .name(entity.getName())
                .role(entity.getRole())
                .organization(entity.getOrganization())
                .email(entity.getEmail())
                .phone(entity.getPhone())
                .strength(entity.getStrength())
                .supportType(entity.getSupportType())
                .offerType(entity.getOfferType())
                .relatedVisionAreaId(id(entity.getRelatedVisionArea()))
                .relatedDreamId(id(entity.getRelatedDream()))
                .relatedGoalId(id(entity.getRelatedGoal()))
                .relatedStepId(id(entity.getRelatedStep()))
                .relatedTaskId(id(entity.getRelatedTask()))
                .status(entity.getStatus())
                .notes(entity.getNotes())
                .flagDishonesty(entity.getFlagDishonesty())
                .flagAnger(entity.getFlagAnger())
                .flagPoorJudgment(entity.getFlagPoorJudgment())
                .flagOutsizedReward(entity.getFlagOutsizedReward())
                .flagFlatteryPressure(entity.getFlagFlatteryPressure())
                .flagGossip(entity.getFlagGossip())
                .flagDisregardBoundaries(entity.getFlagDisregardBoundaries())
                .riskOverrideNote(entity.getRiskOverrideNote())
                .primaryMotivator(entity.getPrimaryMotivator())
                .vettedAt(entity.getVettedAt())
                .workStyleType(entity.getWorkStyleType())
                .archived(entity.isArchived())
                .action(actionOf(entity.getActionTask(), entity.getActionStep()))
                .lastContactOn(entity.getLastContactOn())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .brings(entity.getBrings())
                .iOffer(entity.getIOffer())
                .stage(PartnerStage.of(entity.getStatus()))
                // V109: the list fills this in.
                .openObstacles(null)
                .build();
    }

    public IdealPartnerProfileResponse toResponse(IdealPartnerProfile entity) {
        return new IdealPartnerProfileResponse(entity.getId(), entity.getStep().getId(), entity.getRequiredExperience(),
                entity.getCharacterTraits(), entity.getMotivation(), entity.getOfferInReturn(), entity.isArchived(),
                entity.getCreatedAt(), entity.getUpdatedAt());
    }

    public FearEntryResponse toResponse(FearEntry entity) {
        return new FearEntryResponse(entity.getId(), entity.getFear(), entity.getWorstCase(), entity.getLikelihood(),
                entity.getFirstTest(), id(entity.getRelatedDream()), entity.isArchived(), entity.getCreatedAt(), entity.getUpdatedAt());
    }

    public SelfAssessmentItemResponse toResponse(SelfAssessmentItem entity) {
        return new SelfAssessmentItemResponse(entity.getId(), entity.getDream().getId(), entity.getKind(),
                entity.getDescription(), entity.getEvidence(), entity.getRelevance(), entity.getSource(),
                entity.getOutsideBy(), entity.getOutsideView(), entity.getOutsideAgrees(),
                entity.getOutsideView() != null && Boolean.FALSE.equals(entity.getOutsideAgrees()),
                entity.getCoverMethod(), entity.getCoverNote(), id(entity.getLinkedPartner()), id(entity.getLinkedStep()),
                entity.getLinkedModuleNumber(), entity.getLevel(), entity.isTopGap(), entity.needs(),
                entity.nextAction().map(next -> new SelfAssessmentItemResponse.NextAction(next.stepId(), next.taskId(), next.title(), next.dueOn()))
                        .orElse(null),
                entity.getLinkedHelper() == null ? null : entity.getLinkedHelper().getId(), entity.isCoverExisting(), entity.isArchived(), entity.getCreatedAt(), entity.getUpdatedAt());
    }

    public AttitudeCheckInResponse toResponse(AttitudeCheckIn entity) {
        return new AttitudeCheckInResponse(entity.getId(), entity.getCheckInDate(), entity.getScore(), entity.getNote());
    }

    public GratitudeEntryResponse toResponse(GratitudeEntry entity) {
        return new GratitudeEntryResponse(entity.getId(), entity.getCategory(), entity.getDescription(),
                id(entity.getRelatedDream()), id(entity.getRelatedGoal()), entity.isArchived(),
                entity.getCreatedAt(), entity.getUpdatedAt());
    }

    public CommunicationMessageResponse toResponse(CommunicationMessage entity) {
        return CommunicationMessageResponse.builder()
                .id(entity.getId())
                .partnerId(id(entity.getPartner()))
                .relatedDreamId(id(entity.getRelatedDream()))
                .relatedGoalId(id(entity.getRelatedGoal()))
                .relatedTaskId(id(entity.getRelatedTask()))
                .relatedObstacleId(entity.getRelatedObstacle() == null ? null : entity.getRelatedObstacle().getId())
                .relatedHelperId(entity.getRelatedHelper() == null ? null : entity.getRelatedHelper().getId())
                .audience(entity.getAudience())
                .purpose(entity.getPurpose())
                .subject(entity.getSubject())
                .hook(entity.getHook())
                .problem(entity.getProblem())
                .request(entity.getRequest())
                .benefitToPartner(entity.getBenefitToPartner())
                .wordPicture(entity.getWordPicture())
                .expectedOutcome(entity.getExpectedOutcome())
                .objectionsAndAnswers(entity.getObjectionsAndAnswers())
                .socialProof(entity.getSocialProof())
                .valueComparison(entity.getValueComparison())
                .callToAction(entity.getCallToAction())
                .messageBody(entity.getMessageBody())
                .status(entity.getStatus())
                .followUpDate(entity.getFollowUpDate())
                .noFollowUp(entity.isNoFollowUp())
                .sentOn(entity.getSentOn())
                .replyToMessageId(entity.getReplyTo() == null ? null : entity.getReplyTo().getId())
                .archived(entity.isArchived())
                .action(actionOf(entity.getActionTask(), entity.getActionStep()))
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .theirLoss(entity.getTheirLoss())
                .nextStep(entity.getNextStep())
                .myProof(entity.getMyProof())
                .result(entity.getResult())
                .build();
    }

    public ReviewResponse toResponse(Review entity) {
        return ReviewResponse.builder()
                .id(entity.getId())
                .reviewType(entity.getReviewType())
                .reviewDate(entity.getReviewDate())
                .letterRank(entity.getLetterRank())
                .relatedVisionAreaId(id(entity.getRelatedVisionArea()))
                .relatedDreamId(id(entity.getRelatedDream()))
                .summary(entity.getSummary())
                .completedTasks(entity.getCompletedTasks())
                .delayedTasks(entity.getDelayedTasks())
                .blockedTasks(entity.getBlockedTasks())
                .lessonsLearned(entity.getLessonsLearned())
                .nextActions(entity.getNextActions())
                .diligenceClearVision(entity.getDiligenceClearVision())
                .diligenceWorkedPlan(entity.getDiligenceWorkedPlan())
                .diligenceUsedLeverage(entity.getDiligenceUsedLeverage())
                .diligencePriorityFirst(entity.getDiligencePriorityFirst())
                .diligenceSmarterRoute(entity.getDiligenceSmarterRoute())
                .diligenceRightlyPlanned(entity.getDiligenceRightlyPlanned())
                .diligenceRightlyPerformed(entity.getDiligenceRightlyPerformed())
                .diligenceExpeditious(entity.getDiligenceExpeditious())
                .diligenceEfficient(entity.getDiligenceEfficient())
                .diligenceQualityOutcome(entity.getDiligenceQualityOutcome())
                .diligenceScorePercent(entity.getDiligenceScorePercent())
                .diligenceNote(entity.getDiligenceNote())
                .archived(entity.isArchived())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .weekStart(entity.getWeekStart())
                .topVerseId(entity.getTopVerseId())
                .nextWeekFocus(entity.getNextWeekFocus())
                .draft(entity.isDraft())
                .topItems(java.util.List.of())
                .dreamDecisions(java.util.List.of())
                .followUps(java.util.List.of())
                .build();
    }

    /** V106: only an obstacle with someone Asked has requests that change its next step. */
    private java.util.List<com.visionmapping.service.support.WaitingRequests.Request> requestsOn(Obstacle entity) {
        if (entity.getHelperLinks().stream()
                .noneMatch(link -> link.getHelpStatus() == com.visionmapping.entity.enums.HelpStatus.ASKED)) {
            return java.util.List.of();
        }
        return waitingRequests == null
                ? com.visionmapping.service.support.WaitingRequests.group(java.util.List.of(), entity.getHelperLinks())
                : waitingRequests.on(entity);
    }

    public ObstacleResponse toResponse(Obstacle entity) {
        // V80 (FR-80-03): worked out from the obstacle itself, so every caller gets it.
        ObstacleNextStep.Step nextStep = ObstacleNextStep.of(entity, java.time.LocalDate.now(personClock), requestsOn(entity));
        return ObstacleResponse.builder()
                .id(entity.getId())
                .relatedDreamId(id(entity.getRelatedDream()))
                .relatedGoalId(id(entity.getRelatedGoal()))
                .relatedStepId(id(entity.getRelatedStep()))
                .relatedTaskId(id(entity.getRelatedTask()))
                .title(entity.getTitle())
                .description(entity.getDescription())
                .obstacleType(entity.getObstacleType())
                .severity(entity.getSeverity())
                .letterRank(entity.getLetterRank())
                .solution(entity.getSolution())
                .rootCause(entity.getRootCause())
                .creativeAlternatives(entity.getCreativeAlternatives())
                .conflictIncident(entity.getConflictIncident())
                .conflictCost(entity.getConflictCost())
                .conflictOtherPerspective(entity.getConflictOtherPerspective())
                .conflictLesson(entity.getConflictLesson())
                .conflictPrivateNote(entity.getConflictPrivateNote())
                .conflictNextAction(entity.getConflictNextAction())
                .conflictExpectation(entity.getConflictExpectation())
                .conflictExpectationAgreed(entity.getConflictExpectationAgreed())
                .expectationReleasedAt(entity.getExpectationReleasedAt())
                .conflictNoCharacterAttacks(entity.getConflictNoCharacterAttacks())
                .conflictStayedOnIncident(entity.getConflictStayedOnIncident())
                .conflictNoThreatsOrSarcasm(entity.getConflictNoThreatsOrSarcasm())
                .conflictDefinedWinWin(entity.getConflictDefinedWinWin())
                .criticismOverstated(entity.getCriticismOverstated())
                .criticismDelivery(entity.getCriticismDelivery())
                .criticismSubstance(entity.getCriticismSubstance())
                .helpers(entity.getHelperLinks().stream().map(this::toLinkResponse).toList())
                .status(entity.getStatus())
                .placement(entity.placement())
                .placementExempt(entity.isPlacementExempt())
                .anchorArchived(entity.isAnchorArchived())
                .archived(entity.isArchived())
                .createdAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .action(actionOf(entity.getActionTask(), entity.getActionStep()))
                .nextStep(nextStep == null ? null : nextStep.kind().name())
                .nextStepHelperId(nextStep == null ? null : nextStep.helperId())
                .build();
    }

    /** V38 (D-38-3, BR-38-4): one helper as the obstacle shows it, marked when archived. */
    public ObstacleHelperLinkResponse toLinkResponse(ObstacleHelper link) {
        Helper helper = link.getHelper();
        Partner partner = helper.getPartner();
        // V48 (FR-48-08): a helper that stands for a partner shows the partner's current name.
        return new ObstacleHelperLinkResponse(helper.getId(), helper.getCode(), partner == null ? helper.getName() : partner.getName(), helper.getKind(),
                helper.getCategory(), partner == null ? null : partner.getId(), link.getHelpStatus(), link.getNote(),
                helper.isArchived(), actionOf(link), link.getAskedOn());
    }

    /** V38.9: the task or step acting on a helper link, or null. */
    public static ObstacleHelperLinkResponse.@Nullable Action actionOf(ObstacleHelper link) {
        return actionOf(link.getActionTask(), link.getActionStep());
    }

    /** V38.10: a task or step acting on a helper, partner or message, or null. */
    public static ObstacleHelperLinkResponse.@Nullable Action actionOf(@Nullable TaskItem task, @Nullable VisionStep actionStep) {
        if (task != null) {
            VisionStep step = task.getStep();
            return new ObstacleHelperLinkResponse.Action("TASK", task.getId(), task.getTitle(), task.getStatus(),
                    task.getProgressPercent(), task.isArchived(), step.getId(), step.getGoal().getId(),
                    step.getGoal().getDream().getId());
        }
        VisionStep step = actionStep;
        if (step != null) {
            return new ObstacleHelperLinkResponse.Action("STEP", step.getId(), step.getTitle(), step.getStatus(),
                    step.getProgressPercent(), step.isArchived(), step.getId(), step.getGoal().getId(),
                    step.getGoal().getDream().getId());
        }
        return null;
    }

    public IssueReportResponse toResponse(IssueReport entity) {
        AppUser reporter = entity.getUser();
        return new IssueReportResponse(entity.getId(), entity.getCode(), reporter.getId(), reporter.getFullName(),
                reporter.getEmail(), entity.getReportType(), entity.getTitle(), entity.getDescription(),
                entity.getSeverity(), entity.getContextRoute(), entity.getAppVersion(), entity.getStatus(),
                entity.getResolutionNote(), entity.isArchived(), entity.getCreatedAt(), entity.getUpdatedAt());
    }

    public ProgressLogResponse toResponse(ProgressLog entity) {
        return new ProgressLogResponse(entity.getId(), entity.getRelatedTask().getId(),
                entity.getProgressPercentBefore(), entity.getProgressPercentAfter(), entity.getNote(), entity.getLoggedAt(),
                entity.isArchived());
    }

    @Nullable
    private Long id(@Nullable VisionArea entity) {
        return entity == null ? null : entity.getId();
    }

    @Nullable
    private Long id(@Nullable Dream entity) {
        return entity == null ? null : entity.getId();
    }

    @Nullable
    private Long id(@Nullable Goal entity) {
        return entity == null ? null : entity.getId();
    }

    @Nullable
    private Long id(@Nullable VisionStep entity) {
        return entity == null ? null : entity.getId();
    }

    @Nullable
    private Long id(@Nullable TaskItem entity) {
        return entity == null ? null : entity.getId();
    }

    @Nullable
    private Long id(@Nullable Obstacle entity) {
        return entity == null ? null : entity.getId();
    }

    @Nullable
    private Long id(@Nullable Partner entity) {
        return entity == null ? null : entity.getId();
    }
}
