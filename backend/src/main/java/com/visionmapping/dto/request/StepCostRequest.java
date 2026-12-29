package com.visionmapping.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import java.math.BigDecimal;

/** V134 (FR-134-25): empty means the cost is not known; 0 means free. */
public record StepCostRequest(@DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal estimatedCost) {
}
