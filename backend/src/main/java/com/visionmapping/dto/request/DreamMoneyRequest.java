package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.Currency;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** V134 (FR-134-27): moneyLeft is what is left today, so saving it starts the count again; left out means no money is given. */
public record DreamMoneyRequest(
        @NotNull Currency currency,
        @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal moneyLeft,
        @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal moneyMonthly) {
}
