package com.visionmapping.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * V130 (FR-130-04, D-130-4): how long the first page of a visit took. The page is one of the fixed names, so an
 * address, an id or a word of the plan cannot be sent.
 */
public record PageTimingRequest(
        @NotBlank @Pattern(regexp = "today|dashboard|vision-map|tasks|goals|obstacles|partners") String page,
        @Min(0) @Max(600_000) int contentMs,
        @Min(0) @Max(600_000) int loadMs
) {
}
