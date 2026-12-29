package com.visionmapping.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

/** V134 (FR-134-26): what a step really cost, and the day it was paid. */
public record StepPaymentRequest(@NotNull @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal paidCost, @NotNull LocalDate paidOn) {
}
