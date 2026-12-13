package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.visionmapping.util.PlanStages;

/**
 * V11 Phase 2 (PB-FR-30): save the Build my plan draft and the stage the participant is on.
 * V53 (FR-53-20): the six stage names, and the old ones, which are stored as their V53 stage.
 */
public record PlanDraftRequest(
        @NotNull @Size(max = 20) @Pattern(regexp = PlanStages.PATTERN) String stage,
        @NotNull @Valid PlanDraftContent content) {
}
