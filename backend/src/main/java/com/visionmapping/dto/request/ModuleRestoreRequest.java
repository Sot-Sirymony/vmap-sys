package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** V119 (FR-119-10): version is the version of the text the person was looking at when they asked for the one before. */
public record ModuleRestoreRequest(@NotNull @Positive Integer version) {
}
