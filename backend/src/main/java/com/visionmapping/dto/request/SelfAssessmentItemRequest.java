package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.Relevance;
import com.visionmapping.entity.enums.SelfAssessmentSource;
import com.visionmapping.entity.enums.SituationLevel;
import com.visionmapping.entity.enums.StrengthKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * FR-79 to FR-83: one strength or weakness. Evidence is required (BR-61). The
 * outside view is optional; outsideAgrees is ignored when no view is written.
 */
public record SelfAssessmentItemRequest(
        @NotNull Long dreamId,
        @NotNull StrengthKind kind,
        @NotBlank @Size(max = 300) String description,
        // V79 (FR-79-01, D-79-1): optional; an item without one shows "No example yet".
        @Size(max = 2000) String evidence,
        // V79 (FR-79-02, D-79-2): optional; Matters a lot when not sent.
        Relevance relevance,
        SelfAssessmentSource source,
        @Size(max = 160) String outsideBy,
        @Size(max = 2000) String outsideView,
        Boolean outsideAgrees,
        // V134 (FR-134-18): what the comparison found; kept as it was when not sent.
        SituationLevel level
) {
}
