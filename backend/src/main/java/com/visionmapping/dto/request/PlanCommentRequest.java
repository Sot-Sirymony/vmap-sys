package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.PlanCommentPlace;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** V138 (FR-138-01). */
public record PlanCommentRequest(@NotNull PlanCommentPlace place, @NotNull @Positive Long recordId, @NotBlank @Size(max = 2000) String body) {
}
