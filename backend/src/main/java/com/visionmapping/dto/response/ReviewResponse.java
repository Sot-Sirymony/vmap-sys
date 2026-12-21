package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ReviewType;
import java.time.Instant;
import java.time.LocalDateTime;
import lombok.Builder;

@Builder(toBuilder = true)
public record ReviewResponse(
        Long id,
        ReviewType reviewType,
        LocalDateTime reviewDate,
        String letterRank,
        Long relatedVisionAreaId,
        Long relatedDreamId,
        String summary,
        String completedTasks,
        String delayedTasks,
        String blockedTasks,
        String lessonsLearned,
        String nextActions,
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
        // FR-53: computed — met-count / 10 * 100 when all ten are answered,
        // null when the checklist is skipped or (transiently) unanswered.
        Integer diligenceScorePercent,
        String diligenceNote,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        // V66 (D-66-12).
        java.time.LocalDate weekStart,
        Long topVerseId,
        String nextWeekFocus,
        // V81 (FR-81-06, FR-81-03, FR-81-05).
        boolean draft,
        java.util.List<ReviewTopItemResponse> topItems,
        java.util.List<ReviewDreamDecisionResponse> dreamDecisions
) {
    public ReviewResponse {
        topItems = com.visionmapping.util.Copies.list(topItems);
        dreamDecisions = com.visionmapping.util.Copies.list(dreamDecisions);
    }

    /** V81 (FR-81-03): one of next period's top three; done when its task or step is completed. */
    public record ReviewTopItemResponse(String kind, Long id, String code, String title, String status, boolean done, boolean archived) {
    }

    /** V81 (FR-81-05): the decision on one dream. */
    public record ReviewDreamDecisionResponse(Long dreamId, String dreamCode, String dreamTitle, String decision, String note) {
    }
}
