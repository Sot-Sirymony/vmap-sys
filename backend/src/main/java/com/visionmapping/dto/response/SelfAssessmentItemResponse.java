package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.GapCoverMethod;
import com.visionmapping.entity.enums.Relevance;
import com.visionmapping.entity.enums.SelfAssessmentSource;
import com.visionmapping.entity.enums.SituationLevel;
import com.visionmapping.entity.enums.StrengthKind;
import com.visionmapping.entity.enums.TopGapNeed;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** One strength or weakness. outsideMismatch is true when an outside view was recorded and the user does not agree with it. */
public record SelfAssessmentItemResponse(
        Long id,
        Long dreamId,
        StrengthKind kind,
        String description,
        String evidence,
        Relevance relevance,
        SelfAssessmentSource source,
        String outsideBy,
        String outsideView,
        Boolean outsideAgrees,
        boolean outsideMismatch,
        GapCoverMethod coverMethod,
        String coverNote,
        Long linkedPartnerId,
        Long linkedStepId,
        Integer linkedModuleNumber,
        // V134 (FR-134-17, 21 to 23)
        SituationLevel level,
        boolean topGap,
        List<TopGapNeed> needs,
        NextAction nextAction,
        Long linkedHelperId,
        boolean coverExisting,
        boolean archived,
        Instant createdAt,
        Instant updatedAt
) {
    public SelfAssessmentItemResponse {
        needs = Copies.list(needs);
    }

    /** The step, or the task when {@code taskId} is there, to do next. */
    public record NextAction(Long stepId, Long taskId, String title, LocalDate dueOn) {
    }
}
