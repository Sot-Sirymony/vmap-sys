package com.visionmapping.service.support;

import com.visionmapping.exception.BusinessRuleException;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/** V72.1 (FR-72.1-36): the date rules shared by dreams, goals and steps. */
public final class PlanDates {

    public static final String START_AFTER_TARGET = "The start date must be on or before the target date.";

    private PlanDates() {
    }

    /** A start date after the same item's target date is refused; either may be empty. */
    public static void requireStartNotAfterTarget(@Nullable LocalDate start, @Nullable LocalDate target) {
        if (start != null && target != null && start.isAfter(target)) {
            throw new BusinessRuleException(START_AFTER_TARGET);
        }
    }
}
