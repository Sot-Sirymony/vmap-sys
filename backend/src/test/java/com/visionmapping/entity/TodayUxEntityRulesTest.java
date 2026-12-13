package com.visionmapping.entity;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.enums.WorkStatus;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

/** V52 (BRD 52): a step's completion time and a check-in without a score. */
class TodayUxEntityRulesTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-13T08:00:00Z"), ZoneOffset.UTC);

    @Test
    void aStepKeepsItsFirstCompletionTimeAndLosesItWhenReopened() {
        VisionStep step = VisionStep.builder().status(WorkStatus.NOT_STARTED).progressPercent(BigDecimal.ZERO).build();
        assertThat(step.getCompletedAt()).isNull();

        step.changeStatus(WorkStatus.COMPLETED, CLOCK);
        var first = step.getCompletedAt();
        assertThat(first).isEqualTo(Instant.parse("2026-12-13T08:00:00Z"));
        step.changeStatus(WorkStatus.COMPLETED, CLOCK);
        assertThat(step.getCompletedAt()).isEqualTo(first);

        step.changeStatus(WorkStatus.IN_PROGRESS, CLOCK);
        assertThat(step.getCompletedAt()).isNull();

        step.applyRollup(new BigDecimal("100"), true, CLOCK);
        assertThat(step.getCompletedAt()).isNotNull();
    }

    @Test
    void aCheckInWithoutAScoreSaysSo() {
        assertThat(AttitudeCheckIn.builder().build().scoreText()).isEqualTo("no score");
        assertThat(AttitudeCheckIn.builder().score(4).build().scoreText()).isEqualTo("4");
    }
}
