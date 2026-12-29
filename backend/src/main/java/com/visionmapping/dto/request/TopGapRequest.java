package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;

/** V134 (FR-134-21): the person's own choice of the at most three gaps of a dream to work on first. */
public record TopGapRequest(@NotNull Boolean topGap) {
}
