package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V46 (BRD 46): the preview's time estimate (Q-46-2) and the report's median. */
class StreamlineRulesV46Test {

    @Test
    void theEstimateIsTwentySecondsAnItemPlusTwoMinutesALaterStageRoundedToFive() {
        // 1 item: 0.3 + 8 = 8.3 -> 10; 6 items: 2 + 8 = 10; 30 items: 10 + 8 = 18 -> 20; 60 items: 20 + 8 = 28 -> 30.
        assertThat(StreamlineReviewService.minutes(1)).isEqualTo(10);
        assertThat(StreamlineReviewService.minutes(6)).isEqualTo(10);
        assertThat(StreamlineReviewService.minutes(30)).isEqualTo(20);
        assertThat(StreamlineReviewService.minutes(60)).isEqualTo(30);
    }

    @Test
    void theMedianTakesTheMiddleOrTheMeanOfTheTwoMiddleValues() {
        assertThat(StreamlineResults.median(List.of(new BigDecimal("3"), new BigDecimal("1"), new BigDecimal("2"))))
                .isEqualByComparingTo("2.0");
        assertThat(StreamlineResults.median(List.of(new BigDecimal("1"), new BigDecimal("4"))))
                .isEqualByComparingTo("2.5");
    }

    @Test
    void onlyStagesOneAndTwoMustBeFinishedItemByItem() {
        assertThat(StreamlineReviewService.requiredStage(1)).isTrue();
        assertThat(StreamlineReviewService.requiredStage(2)).isTrue();
        assertThat(StreamlineReviewService.requiredStage(3)).isFalse();
    }
}
