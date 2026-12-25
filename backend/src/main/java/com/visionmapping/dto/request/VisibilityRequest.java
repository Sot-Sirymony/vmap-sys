package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;

/** V102.1: {@code true} hides the record, {@code false} shows it. */
public record VisibilityRequest(@NotNull Boolean hidden) {
}
