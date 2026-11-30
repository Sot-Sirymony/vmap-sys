package com.visionmapping.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** V38.6: a progress percentage typed for a dream, goal or step that has nothing under it. */
public record ProgressUpdateRequest(
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal progressPercent
) {
}
