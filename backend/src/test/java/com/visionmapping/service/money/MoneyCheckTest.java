package com.visionmapping.service.money;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.service.money.MoneyCheck.Need;
import com.visionmapping.service.money.MoneyCheck.Shortage;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V134 (6.6): the example of the BRD, and the edges of its rules. */
class MoneyCheckTest {

    private static final YearMonth JANUARY = YearMonth.of(2027, 1);
    private static final Need COURSE = need(3, 2, "900");

    @Test
    void theExampleIsShortByOneHundredInFebruary() {
        MoneyCheck check = example(COURSE);

        assertThat(check.firstShortage()).contains(new Shortage(YearMonth.of(2027, 2), new BigDecimal("100")));
        assertThat(check.fitsFrom(COURSE)).contains(YearMonth.of(2027, 3));
        assertThat(check.leftNow()).isEqualByComparingTo("1500");
    }

    @Test
    void movingTheCourseToMarchSolvesIt() {
        assertThat(example(need(3, 3, "900")).firstShortage()).isEmpty();
    }

    @Test
    void theMonthlyAmountComesOnTheFirstDayOfEachLaterMonth() {
        // Given on 20 January: nothing more in January, and $100 on 1 February.
        MoneyCheck short1 = new MoneyCheck(BigDecimal.ZERO, new BigDecimal("100"), LocalDate.of(2027, 1, 20), BigDecimal.ZERO,
                List.of(need(1, 1, "50")), JANUARY);
        assertThat(short1.firstShortage()).contains(new Shortage(JANUARY, new BigDecimal("50")));
        assertThat(short1.fitsFrom(need(1, 1, "50"))).contains(YearMonth.of(2027, 2));
    }

    @Test
    void paymentsThatAreMoreThanTheMoneyAreAShortageNow() {
        MoneyCheck check = new MoneyCheck(new BigDecimal("100"), BigDecimal.ZERO, LocalDate.of(2027, 1, 1), new BigDecimal("130"), List.of(), JANUARY);
        assertThat(check.firstShortage()).contains(new Shortage(JANUARY, new BigDecimal("30")));
    }

    @Test
    void aCostThatNeverFitsHasNoMonth() {
        Need house = need(1, 1, "50000");
        assertThat(new MoneyCheck(BigDecimal.ONE, BigDecimal.ONE, LocalDate.of(2027, 1, 1), BigDecimal.ZERO, List.of(house), JANUARY).fitsFrom(house))
                .isEmpty();
    }

    @Test
    void aCostDatedInThePastCountsForThisMonth() {
        assertThat(MoneyCheck.monthOf(LocalDate.of(2026, 11, 3), JANUARY)).isEqualTo(JANUARY);
        assertThat(MoneyCheck.monthOf(LocalDate.of(2027, 2, 3), JANUARY)).isEqualTo(YearMonth.of(2027, 2));
    }

    private static MoneyCheck example(Need course) {
        return new MoneyCheck(new BigDecimal("1500"), new BigDecimal("100"), LocalDate.of(2027, 1, 4), BigDecimal.ZERO,
                List.of(need(1, 1, "300"), need(2, 2, "500"), course, need(4, 8, "400")), JANUARY);
    }

    private static Need need(long step, int month, String amount) {
        return new Need(step, YearMonth.of(2027, month), new BigDecimal(amount));
    }
}
