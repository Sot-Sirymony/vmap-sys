package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.AppUser;
import com.visionmapping.service.support.GrowthClock;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V66 pure rules: profile bands, chain scores, focus ties, launch stages, engines and the user's clock. */
class GrowthRulesTest {

    @Test
    void profileBandsFollowTheTotal() {
        assertThat(GrowthAssessmentService.band(50)).isEqualTo("ACHIEVER");
        assertThat(GrowthAssessmentService.band(40)).isEqualTo("ACHIEVER");
        assertThat(GrowthAssessmentService.band(39)).isEqualTo("PURSUER");
        assertThat(GrowthAssessmentService.band(25)).isEqualTo("PURSUER");
        assertThat(GrowthAssessmentService.band(24)).isEqualTo("DRIFTER");
    }

    @Test
    void chainScoresRoundHalvesUpAndTiesGoToTheLowerChain() {
        List<Integer> answers = List.of(1, 1, 2, 5, 5, 6, 9, 9, 9, 1, 1, 1, 9, 9, 9, 3, 3, 3);
        List<Integer> scores = GrowthAssessmentService.chainScores(answers);
        assertThat(scores).containsExactly(1, 5, 9, 1, 9, 3);
        assertThat(GrowthAssessmentService.focusIndex(scores)).isEqualTo(2);
    }

    @Test
    void launchStageNamesFollowThePercentDone() {
        assertThat(GrowthSummaryService.stageFor(0)).isEqualTo("LAUNCH_PAD");
        assertThat(GrowthSummaryService.stageFor(25)).isEqualTo("LIFT_OFF");
        assertThat(GrowthSummaryService.stageFor(50)).isEqualTo("CLIMB");
        assertThat(GrowthSummaryService.stageFor(75)).isEqualTo("NEAR_ORBIT");
        assertThat(GrowthSummaryService.stageFor(100)).isEqualTo("ORBIT");
    }

    @Test
    void enginesCountOnlyTheOnesUsed() {
        assertThat(GrowthSummaryService.engines(true, false, true, false, true).used()).isEqualTo(3);
        assertThat(GrowthSummaryService.engines(false, true, false, true, false).used()).isEqualTo(2);
    }

    @Test
    void csvCellsAreQuotedAndSectionNamesReadAsWords() throws Exception {
        tools.jackson.databind.ObjectMapper mapper = new tools.jackson.databind.ObjectMapper();
        String csv = AccountFilesService.csv(List.of(mapper.readTree("{\"a\":\"x\",\"b\":null}"), mapper.readTree("{\"b\":[1,2],\"c\":\"+1\"}")));
        assertThat(csv).isEqualTo("\"a\",\"b\",\"c\"\r\n\"x\",\"\",\"\"\r\n\"\",\"[1,2]\",\"'+1\"\r\n");
        assertThat(AccountFilesService.csv(List.of())).isEqualTo("\r\n");
        assertThat(AccountFilesService.title("growth.dailyEntries")).isEqualTo("Daily entries");
        assertThat(AccountFilesService.title("account")).isEqualTo("Account");
        assertThat(AccountFilesService.title("")).isEmpty();
    }

    @Test
    void aPersonHasOneZoneAndWithoutOneTheServersDayCounts() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-16T20:00:00Z"), ZoneOffset.UTC);
        GrowthClock growthClock = new GrowthClock(clock);
        AppUser user = new AppUser();
        assertThat(growthClock.zoneOf(user)).isEqualTo(ZoneOffset.UTC);
        user.setReminderTimeZone("Not/AZone");
        assertThat(growthClock.zoneOf(user)).isEqualTo(ZoneOffset.UTC);
        user.setReminderTimeZone("Asia/Phnom_Penh");
        assertThat(growthClock.today(user)).isEqualTo(LocalDate.of(2026, 12, 17));
        user.setTimeZone(" ");
        assertThat(growthClock.zoneOf(user)).isEqualTo(ZoneOffset.UTC);
        // V111 (FR-111-01): the reminder zone follows it.
        user.setTimeZone("America/New_York");
        assertThat(growthClock.today(user)).isEqualTo(LocalDate.of(2026, 12, 16));
        assertThat(user.getReminderTimeZone()).isEqualTo("America/New_York");
        assertThat(GrowthClock.weekStart(LocalDate.of(2026, 12, 20))).isEqualTo(LocalDate.of(2026, 12, 14));
        assertThat(GrowthClock.isKnownZone("Europe/Paris")).isTrue();
        assertThat(GrowthClock.isKnownZone("Nowhere")).isFalse();
    }
}
