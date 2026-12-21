package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.DreamDecision;
import com.visionmapping.entity.enums.ReviewItemKind;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

public record ReviewRequest(
        @NotNull ReviewType reviewType,
        // V81 (FR-81-01): optional; left out, it is now in the user's own time zone.
        LocalDateTime reviewDate,
        // Optional, a single uppercase letter; ties allowed — see Dream.letterRank (FR-57).
        @Pattern(regexp = "^[A-Z]$", message = "Letter rank must be exactly one uppercase letter (A-Z).") String letterRank,
        Long relatedVisionAreaId,
        Long relatedDreamId,
        @Size(max = 3000) String summary,
        @Size(max = 3000) String completedTasks,
        @Size(max = 3000) String delayedTasks,
        @Size(max = 3000) String blockedTasks,
        @Size(max = 3000) String lessonsLearned,
        @Size(max = 3000) String nextActions,
        Boolean diligenceClearVision,
        Boolean diligenceWorkedPlan,
        Boolean diligenceUsedLeverage,
        Boolean diligencePriorityFirst,
        Boolean diligenceSmarterRoute,
        Boolean diligenceRightlyPlanned,
        Boolean diligenceRightlyPerformed,
        Boolean diligenceExpeditious,
        Boolean diligenceEfficient,
        Boolean diligenceQualityOutcome,
        @Size(max = 2000) String diligenceNote,
        // FR-59.3: optional — if answered, spawns a Person-agnostic (OTHER
        // category) GratitudeEntry; never persisted on the Review itself.
        @Size(max = 2000) String gratitudeNote,
        // V66 (D-66-12): the reviewed week (its Monday), its top verse and next week's focus. Left out keeps
        // what is saved; topVerseId 0 and a blank focus clear.
        java.time.LocalDate weekStart,
        Long topVerseId,
        @Size(max = 2000) String nextWeekFocus,
        // V81 (FR-81-06): true saves a weekly or monthly review unfinished. Left out: finished on create, kept on update.
        Boolean draft,
        // V81 (FR-81-03): next period's top three. Left out keeps them; an empty list clears them.
        @Size(max = 3, message = "Choose up to three.") List<@Valid @NotNull ReviewTopItemRef> topItems,
        // V81 (FR-81-05): a monthly review's dream decisions. Left out keeps them; an empty list clears them.
        @Size(max = 100) List<@Valid @NotNull ReviewDreamDecisionRequest> dreamDecisions
) {
    public ReviewRequest {
        topItems = com.visionmapping.util.Copies.list(topItems);
        dreamDecisions = com.visionmapping.util.Copies.list(dreamDecisions);
    }

    /** V81 (FR-81-03): a task or step chosen as one of next period's top three. */
    public record ReviewTopItemRef(@NotNull ReviewItemKind kind, @NotNull @Positive Long id) {
    }

    /** V81 (FR-81-05): Keep, Revise or Pause on one dream, with an optional note. */
    public record ReviewDreamDecisionRequest(@NotNull @Positive Long dreamId, @NotNull DreamDecision decision,
            @Size(max = 1000) String note) {
    }

    /** The request before V81, with the V81 fields left out. */
    public ReviewRequest(ReviewType reviewType, LocalDateTime reviewDate, String letterRank, Long relatedVisionAreaId, Long relatedDreamId, String summary, String completedTasks, String delayedTasks, String blockedTasks, String lessonsLearned, String nextActions, Boolean diligenceClearVision, Boolean diligenceWorkedPlan, Boolean diligenceUsedLeverage, Boolean diligencePriorityFirst, Boolean diligenceSmarterRoute, Boolean diligenceRightlyPlanned, Boolean diligenceRightlyPerformed, Boolean diligenceExpeditious, Boolean diligenceEfficient, Boolean diligenceQualityOutcome, String diligenceNote, String gratitudeNote, java.time.LocalDate weekStart, Long topVerseId, String nextWeekFocus) {
        this(reviewType, reviewDate, letterRank, relatedVisionAreaId, relatedDreamId, summary, completedTasks, delayedTasks, blockedTasks, lessonsLearned, nextActions, diligenceClearVision, diligenceWorkedPlan, diligenceUsedLeverage, diligencePriorityFirst, diligenceSmarterRoute, diligenceRightlyPlanned, diligenceRightlyPerformed, diligenceExpeditious, diligenceEfficient, diligenceQualityOutcome, diligenceNote, gratitudeNote, weekStart, topVerseId, nextWeekFocus, null, null, null);
    }

    /** The request before V66, with the V66 fields left out. */
    public ReviewRequest(ReviewType reviewType, LocalDateTime reviewDate, String letterRank, Long relatedVisionAreaId, Long relatedDreamId, String summary, String completedTasks, String delayedTasks, String blockedTasks, String lessonsLearned, String nextActions, Boolean diligenceClearVision, Boolean diligenceWorkedPlan, Boolean diligenceUsedLeverage, Boolean diligencePriorityFirst, Boolean diligenceSmarterRoute, Boolean diligenceRightlyPlanned, Boolean diligenceRightlyPerformed, Boolean diligenceExpeditious, Boolean diligenceEfficient, Boolean diligenceQualityOutcome, String diligenceNote, String gratitudeNote) {
        this(reviewType, reviewDate, letterRank, relatedVisionAreaId, relatedDreamId, summary, completedTasks, delayedTasks, blockedTasks, lessonsLearned, nextActions, diligenceClearVision, diligenceWorkedPlan, diligenceUsedLeverage, diligencePriorityFirst, diligenceSmarterRoute, diligenceRightlyPlanned, diligenceRightlyPerformed, diligenceExpeditious, diligenceEfficient, diligenceQualityOutcome, diligenceNote, gratitudeNote, null, null, null);
    }
}
