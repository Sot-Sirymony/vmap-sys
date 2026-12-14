package com.visionmapping.util;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** V53 (FR-53-01): the old eight stage names map to the six. */
class PlanStagesTest {

    @Test
    void oldStagesMapToTheStageThatNowHoldsTheirContent() {
        assertThat(PlanStages.current("CLARIFY")).isEqualTo("DREAM");
        // V57 (D-57-1): Inner blockers is a step of its own again.
        assertThat(PlanStages.current("INNER")).isEqualTo("INNER");
        assertThat(PlanStages.current("HELPERS")).isEqualTo("STEPS");
        assertThat(PlanStages.current("DATES")).isEqualTo("WHEN");
        assertThat(PlanStages.current("SCHEDULE")).isEqualTo("WHEN");
    }

    @Test
    void newStagesAreKeptAndAnythingElseOpensYourDream() {
        for (String stage : new String[] {"DREAM", "INNER", "GOALS", "STEPS", "TASKS", "WHEN", "REVIEW"}) {
            assertThat(PlanStages.current(stage)).isEqualTo(stage);
        }
        assertThat(PlanStages.current(null)).isEqualTo("DREAM");
        assertThat(PlanStages.current("ELSEWHERE")).isEqualTo("DREAM");
        assertThat("SCHEDULE".matches(PlanStages.PATTERN)).isTrue();
        assertThat("ELSEWHERE".matches(PlanStages.PATTERN)).isFalse();
    }
}
