package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * V113 (FR-113-07): Undo after Discard draft. The page still holds the draft it
 * discarded and sends it back, with the AI requests it had used.
 */
public record PlanDraftRestoreRequest(@NotNull @Valid PlanDraftRequest draft, @Min(0) @Max(10_000) int aiRequestsUsed) {
}
