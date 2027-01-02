package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Currency;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V134 (FR-134-27, FR-134-28): the money of one dream, for its owner only. leftNow is what the count of 6.6 says is left
 * this month. withoutDate is the part of total that no month of the count has.
 */
public record DreamMoneyResponse(Currency currency, @Nullable BigDecimal moneyLeft, @Nullable BigDecimal moneyMonthly,
                                 @Nullable LocalDate givenOn, @Nullable BigDecimal leftNow, BigDecimal total, BigDecimal paid,
                                 BigDecimal withoutDate, int withoutCost, List<GoalCost> goals, List<StepCostResponse> steps) {

    public DreamMoneyResponse {
        goals = Copies.list(goals);
        steps = Copies.list(steps);
    }

    /** withoutCost: its open steps whose cost is not known. */
    public record GoalCost(Long goalId, BigDecimal total, int withoutCost) {
    }
}
