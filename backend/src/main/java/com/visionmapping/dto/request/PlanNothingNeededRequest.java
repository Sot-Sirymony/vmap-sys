package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** V54 (FR-54-09): "Nothing needed for now" on one Plan checklist row, with an optional note. */
public record PlanNothingNeededRequest(
        @NotNull @Pattern(regexp = "RESOURCES|PEOPLE") String row,
        @Size(max = 500) String note
) {
}
