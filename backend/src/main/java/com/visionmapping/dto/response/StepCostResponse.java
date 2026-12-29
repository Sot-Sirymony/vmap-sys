package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Currency;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** V134 (FR-134-25, FR-134-26): for the owner only. */
public record StepCostResponse(Long stepId, Currency currency, @Nullable BigDecimal estimatedCost, @Nullable BigDecimal paidCost,
                               @Nullable LocalDate paidOn) {
}
