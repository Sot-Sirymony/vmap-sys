package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;

/** V134 (D-134-1): the comparison by AI is only for dreams about work or study. */
public record AboutWorkRequest(@NotNull Boolean aboutWork) {
}
