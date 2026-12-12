package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.StreamlineReviewResult;
import com.visionmapping.entity.enums.RequirementSource;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

/** V45 (BRD 45): the add-back hint, named owners and the 90-day outcome, without a database. */
class StreamlineRulesV45Test {

    @Test
    void theHintShowsWhenFewerThanOneInTenCameBack() {
        // AC-45-08 and AC-45-09.
        assertThat(StreamlineReviewService.addBackHint(14, 1)).isTrue();
        assertThat(StreamlineReviewService.addBackHint(10, 1)).isFalse();
        assertThat(StreamlineReviewService.addBackHint(3, 0)).isTrue();
        assertThat(StreamlineReviewService.addBackHint(0, 0)).isFalse();
    }

    @Test
    void onlyAPartnerMentorCoachOrOrganisationNeedsANamedPerson() {
        assertThat(StreamlineReviewService.needsNamedOwner(RequirementSource.PARTNER)).isTrue();
        assertThat(StreamlineReviewService.needsNamedOwner(RequirementSource.MENTOR)).isTrue();
        assertThat(StreamlineReviewService.needsNamedOwner(RequirementSource.COACH)).isTrue();
        assertThat(StreamlineReviewService.needsNamedOwner(RequirementSource.ORGANISATION)).isTrue();
        assertThat(StreamlineReviewService.needsNamedOwner(RequirementSource.SELF)).isFalse();
        assertThat(StreamlineReviewService.needsNamedOwner(RequirementSource.NOT_SURE)).isFalse();
        assertThat(StreamlineReviewService.needsNamedOwner(null)).isFalse();
    }

    @Test
    void theOutcomeComparesTheActualMedianWithTheBaseline() {
        assertThat(result("4.0", "3.0").outcome()).isEqualTo("FASTER");
        assertThat(result("4.0", "5.5").outcome()).isEqualTo("SLOWER");
        assertThat(result("4.0", "4.0").outcome()).isEqualTo("SAME");
        assertThat(result(null, "4.0").outcome()).isEqualTo("NO_DATA");
        assertThat(result("4.0", null).outcome()).isEqualTo("NO_DATA");
    }

    private static StreamlineReviewResult result(String baseline, String actual) {
        return StreamlineReviewResult.builder()
                .baselineCycleDays(baseline == null ? null : new BigDecimal(baseline))
                .actualCycleDays(actual == null ? null : new BigDecimal(actual))
                .build();
    }
}
