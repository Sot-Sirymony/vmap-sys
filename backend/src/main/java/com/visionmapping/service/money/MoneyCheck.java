package com.visionmapping.service.money;

import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.TreeSet;
import java.util.stream.IntStream;

/**
 * V134 (6.6): counts the money of a dream month by month. The monthly amount comes on the first day of each month after the
 * one the money was given in; paid is what was paid since then; needs are the costs still to pay.
 */
record MoneyCheck(BigDecimal left, BigDecimal monthly, LocalDate givenOn, BigDecimal paid, List<Need> needs, YearMonth now) {

    private static final int MONTHS_AHEAD = 24;

    MoneyCheck {
        needs = Copies.list(needs);
    }

    /** A cost still to pay, in the month it is needed. */
    record Need(Long stepId, YearMonth month, BigDecimal amount) {
    }

    record Shortage(YearMonth month, BigDecimal missing) {
    }

    /** Rule 4: a cost dated in the past counts for this month. */
    static YearMonth monthOf(LocalDate date, YearMonth now) {
        YearMonth month = YearMonth.from(date);
        return month.isBefore(now) ? now : month;
    }

    BigDecimal leftNow() {
        return moneyIn(now).subtract(paid);
    }

    /** Rule 6: the first month in which the costs so far are more than the money so far. */
    Optional<Shortage> firstShortage() {
        return firstShortage(needs);
    }

    /** The first later month in which this cost leaves no month short. */
    Optional<YearMonth> fitsFrom(Need need) {
        return IntStream.rangeClosed(1, MONTHS_AHEAD).mapToObj(need.month()::plusMonths).filter(month -> {
            List<Need> moved = needs.stream()
                    .map(other -> other.stepId().equals(need.stepId()) ? new Need(need.stepId(), month, need.amount()) : other).toList();
            return firstShortage(moved).isEmpty();
        }).findFirst();
    }

    private Optional<Shortage> firstShortage(List<Need> costs) {
        TreeSet<YearMonth> months = new TreeSet<>();
        months.add(now);
        costs.forEach(cost -> months.add(cost.month()));
        for (YearMonth month : months) {
            BigDecimal needed = costs.stream().filter(cost -> !cost.month().isAfter(month)).map(Need::amount)
                    .reduce(paid, BigDecimal::add);
            BigDecimal missing = needed.subtract(moneyIn(month));
            if (missing.signum() > 0) {
                return Optional.of(new Shortage(month, missing));
            }
        }
        return Optional.empty();
    }

    private BigDecimal moneyIn(YearMonth month) {
        long added = Math.max(0, ChronoUnit.MONTHS.between(YearMonth.from(givenOn), month));
        return left.add(monthly.multiply(BigDecimal.valueOf(added)));
    }
}
