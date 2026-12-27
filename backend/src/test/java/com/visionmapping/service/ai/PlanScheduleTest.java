package com.visionmapping.service.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanDraftContent.DraftGoal;
import com.visionmapping.dto.request.PlanDraftContent.DraftStep;
import com.visionmapping.dto.request.PlanDraftContent.DraftTask;
import com.visionmapping.dto.response.PlanScheduleResponses.DateChange;
import com.visionmapping.dto.response.PlanScheduleResponses.DateNotFixed;
import com.visionmapping.dto.response.PlanScheduleResponses.LoadWeek;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.service.ai.PlanWeekLoad.Work;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.WorkDays;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

/** V76 Phase 3 (FR-76-32 to FR-76-38): proposed dates and the weekly load, by rules, without the database. */
class PlanScheduleTest {

    /** A Monday. */
    private static final LocalDate TODAY = LocalDate.of(2027, 3, 1);
    private static final WorkDays WEEKDAYS = WorkDays.of(null);

    private final EntityLookup lookup = mock(EntityLookup.class);

    @Test
    void workingDaysReadTheStoredListAndFallBackToWeekdays() {
        assertThat(WEEKDAYS.codes()).containsExactly("MON", "TUE", "WED", "THU", "FRI");
        assertThat(WorkDays.of(null).perWeek()).isEqualTo(5);
        WorkDays some = WorkDays.of("SUN,WED");
        assertThat(some.codes()).containsExactly("WED", "SUN");
        assertThat(some.onOrBefore(TODAY)).isEqualTo(TODAY.minusDays(1));
        assertThat(some.onOrAfter(TODAY)).isEqualTo(TODAY.plusDays(2));
    }

    /** AC-76-10: longer steps get longer windows; nothing before today or after its parent; working days only. */
    @Test
    void fillSpreadsStepsByTheirHoursAndTasksInsideThem() {
        LocalDate end = TODAY.plusDays(40);
        PlanDates plan = plan(dream(end), goal("g1", null, step("s1", null, 2, null), step("s2", null, 12, null,
                task("t1", null, 0), task("t2", null, 0)), step("s3", TODAY.plusDays(3), 1, null), step("s4", null, 0, null)));
        PlanDateFiller filler = new PlanDateFiller(plan, WEEKDAYS);
        filler.fill();
        assertThat(filler.notFixed()).isEmpty();
        List<DateChange> changes = plan.changes();
        assertThat(changes).extracting(DateChange::itemKey).containsExactly("g1", "s1", "s2", "t1", "t2", "s4");
        assertThat(changes.get(0).to()).isEqualTo(end);
        LocalDate first = dateOf(changes, "s1");
        LocalDate second = dateOf(changes, "s2");
        assertThat(first).isAfterOrEqualTo(TODAY).isBefore(second);
        assertThat(first.until(second).getDays() + first.until(second).getMonths() * 30).isGreaterThan(TODAY.until(first).getDays() * 3);
        assertThat(dateOf(changes, "t1")).isBefore(dateOf(changes, "t2"));
        assertThat(dateOf(changes, "t2")).isBeforeOrEqualTo(second);
        assertThat(changes.stream().skip(1).map(change -> change.to().getDayOfWeek()))
                .doesNotContain(DayOfWeek.SATURDAY, DayOfWeek.SUNDAY);
        assertThat(changes.get(3)).satisfies(change -> {
            assertThat(change.goalKey()).isEqualTo("g1");
            assertThat(change.stepKey()).isEqualTo("s2");
            assertThat(change.from()).isNull();
        });
        assertThat(plan.newDreamDate()).isNull();
    }

    /** FR-76-32: a step opens on the date of the step it waits for, wherever that is in the list or already saved. */
    @Test
    void fillStartsAWaitingStepAfterTheOneItWaitsFor() {
        when(lookup.step(9L)).thenReturn(VisionStep.builder().id(9L).title("Saved").targetDate(TODAY.plusDays(20)).build());
        PlanDates plan = plan(dream(null), goal("g1", TODAY.plusDays(28), step("s1", null, 0, "s2"), step("s2", null, 0, null),
                step("s3", null, 0, "saved:9")));
        new PlanDateFiller(plan, WEEKDAYS).fill();
        List<DateChange> changes = plan.changes();
        assertThat(dateOf(changes, "s1")).isAfter(dateOf(changes, "s2"));
        assertThat(dateOf(changes, "s3")).isAfterOrEqualTo(TODAY.plusDays(20)).isBeforeOrEqualTo(TODAY.plusDays(28));
    }

    @Test
    void fillWithoutADreamDateGivesAboutThreeMonthsAndLeavesWhatHasPassed() {
        PlanDates open = plan(dream(null), goal("g1", null, step("s1", null, 0, null)));
        new PlanDateFiller(open, WEEKDAYS).fill();
        assertThat(open.changes().get(0).to()).isEqualTo(WEEKDAYS.onOrBefore(TODAY.plusDays(90)));

        PlanDates passed = plan(dream(TODAY.minusDays(1)), goal("g1", null, step("s1", null, 0, null, task("t1", null, 0))));
        PlanDateFiller filler = new PlanDateFiller(passed, WEEKDAYS);
        filler.fill();
        assertThat(passed.changes()).isEmpty();
        assertThat(filler.notFixed()).extracting(DateNotFixed::reason).containsOnly(PlanDateFiller.DREAM_PASSED);
    }

    /** FR-76-33: every rule problem goes, parents first, and what is left says why. */
    @Test
    void fixMovesEveryDateInsideItsParent() {
        PlanDates plan = plan(dream(TODAY.plusDays(60)), goal("g1", TODAY.plusDays(80),
                step("s1", TODAY.minusDays(5), 0, null, task("t1", TODAY.plusDays(9), 0)),
                step("s2", TODAY.plusDays(90), 0, null), step("s3", TODAY.plusDays(2), 0, "s2"), step("s4", null, 0, null)));
        PlanDateFiller filler = new PlanDateFiller(plan, WEEKDAYS);
        filler.fix();
        List<DateChange> changes = plan.changes();
        assertThat(filler.notFixed()).isEmpty();
        assertThat(dateOf(changes, "g1")).isEqualTo(TODAY.plusDays(60));
        assertThat(dateOf(changes, "s1")).isEqualTo(TODAY);
        assertThat(dateOf(changes, "t1")).isEqualTo(TODAY);
        assertThat(dateOf(changes, "s2")).isEqualTo(TODAY.plusDays(60));
        assertThat(dateOf(changes, "s3")).isEqualTo(TODAY.plusDays(60));
        assertThat(dateOf(changes, "s4")).isNotNull();
        assertThat(plan.newDreamDate()).isNull();
    }

    /** FR-76-33: only when a step waits for something later than its goal do the goal, then the dream, move later. */
    @Test
    void fixMovesTheParentsOnlyWhenNothingElseCan() {
        LocalDate waited = TODAY.plusDays(50);
        when(lookup.step(9L)).thenReturn(VisionStep.builder().id(9L).title("Saved").targetDate(waited).build());
        PlanDraftContent content = content(goal("g1", TODAY.plusDays(20), step("s1", TODAY.plusDays(10), 0, "saved:9")));

        PlanDates plan = PlanDates.of(dream(TODAY.plusDays(30)), content, lookup, TODAY);
        PlanDateFiller filler = new PlanDateFiller(plan, WEEKDAYS);
        filler.fix();
        assertThat(filler.notFixed()).isEmpty();
        assertThat(dateOf(plan.changes(), "g1")).isEqualTo(waited);
        assertThat(dateOf(plan.changes(), "s1")).isEqualTo(waited);
        assertThat(plan.newDreamDate()).isEqualTo(waited);

        Dream fixed = Dream.builder().id(5L).targetDate(TODAY.plusDays(30)).scheduleMode(ScheduleMode.TOP_DOWN_FIXED).build();
        PlanDates held = PlanDates.of(fixed, content, lookup, TODAY);
        PlanDateFiller heldFiller = new PlanDateFiller(held, WEEKDAYS);
        heldFiller.fix();
        assertThat(held.newDreamDate()).isNull();
        assertThat(heldFiller.notFixed()).extracting(DateNotFixed::reason).containsExactly(PlanDateFiller.DREAM_FIXED);
    }

    @Test
    void fixCannotMoveWhatIsAlreadyInThePlan() {
        when(lookup.goal(3L)).thenReturn(Goal.builder().id(3L).title("Saved goal").targetDate(TODAY.minusDays(2)).build());
        when(lookup.step(8L)).thenReturn(VisionStep.builder().id(8L).title("Saved step").targetDate(TODAY.minusDays(3)).build());
        DraftStep onSaved = new DraftStep("s2", 8L, "x", null, null, null, null, true, null, null, false, false,
                List.of(task("t1", TODAY.plusDays(1), 0)), null, null, null);
        DraftGoal goal = new DraftGoal("g1", 3L, "x", null, null, null, null, false, null, false, false,
                List.of(step("s1", TODAY.plusDays(4), 0, null), onSaved), false);
        PlanDates plan = plan(dream(TODAY.plusDays(30)), goal);
        PlanDateFiller filler = new PlanDateFiller(plan, WEEKDAYS);
        filler.fix();
        assertThat(plan.changes()).isEmpty();
        assertThat(filler.notFixed()).extracting(DateNotFixed::reason).containsExactly(PlanDateFiller.GOAL_SAVED, PlanDateFiller.STEP_SAVED);
    }

    /** AC-76-11: 12 hours over three weeks count 4 in each, not 12 in one. */
    @Test
    void hoursAreSpreadOverTheWorkingDaysFromStartToDue() {
        double[] weeks = new double[4];
        PlanWeekLoad.add(weeks, TODAY, new Work(TODAY, TODAY.plusDays(18), 12), WEEKDAYS);
        assertThat(weeks).containsExactly(4, 4, 4, 0);
        double[] past = new double[2];
        PlanWeekLoad.add(past, TODAY, new Work(TODAY.minusDays(14), TODAY.plusDays(4), 12), WEEKDAYS);
        assertThat(past).containsExactly(4, 0);
        // Work on a weekend only still counts, in the week it is due; a start after the due date counts as the due date.
        double[] weekend = new double[1];
        PlanWeekLoad.add(weekend, TODAY, new Work(TODAY.plusDays(5), TODAY.plusDays(6), 3), WEEKDAYS);
        PlanWeekLoad.add(weekend, TODAY, new Work(TODAY.plusDays(9), TODAY.plusDays(2), 2), WEEKDAYS);
        assertThat(weekend).containsExactly(5);
    }

    @Test
    void theWeeksStackSavedAndNewWorkAndNameWhatIsLeftOut() {
        PlanDates plan = plan(dream(TODAY.plusWeeks(30)), goal("g1", TODAY.plusWeeks(30), step("s1", TODAY.plusDays(4), 4, null),
                step("s2", TODAY.plusDays(4), 9, null, task("t1", TODAY.plusDays(3), 0), task("t2", null, 2)),
                step("s3", TODAY.plusWeeks(29), 0, null)));
        PlanWeekLoad load = load(plan, 5, List.of(new Work(TODAY, TODAY.plusDays(1), 3), new Work(TODAY.plusWeeks(28), TODAY.plusWeeks(28), 7)));
        List<LoadWeek> weeks = load.weeks();
        assertThat(weeks).hasSize(26);
        assertThat(weeks.get(0)).isEqualTo(new LoadWeek(TODAY, new BigDecimal("3.0"), new BigDecimal("4.0"), true));
        assertThat(weeks.get(1).full()).isFalse();
        assertThat(load.later()).isEqualByComparingTo("7");
        assertThat(load.withoutHours()).isEqualTo(2);
        assertThat(load.withoutDate()).isEqualTo(1);
        assertThat(load.anyFull()).isTrue();
        assertThat(new PlanWeekLoad(plan, List.of(), WEEKDAYS, null).anyFull()).isFalse();
    }

    /** FR-76-38: Spread the work stays inside each parent's date and behind nothing that waits. */
    @Test
    void spreadMovesNewWorkOutOfFullWeeks() {
        PlanDates plan = plan(dream(TODAY.plusWeeks(6)), goal("g1", TODAY.plusWeeks(6), step("s1", TODAY.plusDays(4), 5, null),
                step("s2", TODAY.plusDays(4), 5, null), step("s3", TODAY.plusDays(4), 5, null), step("s4", TODAY.plusDays(4), 0, "s1")));
        PlanWeekLoad load = load(plan, 7, List.of());
        load.spread();
        assertThat(load.anyFull()).isFalse();
        assertThat(plan.changes()).isNotEmpty().allMatch(change -> !change.to().isAfter(TODAY.plusWeeks(6)));
        // s4 waits for s1, so s1 stayed.
        assertThat(plan.changes()).extracting(DateChange::itemKey).doesNotContain("s1", "s4");
    }

    @Test
    void spreadStopsWhenNothingMoreCanMove() {
        PlanDates plan = plan(dream(TODAY.plusDays(4)), goal("g1", TODAY.plusDays(4), step("s1", TODAY.plusDays(4), 30, null)));
        PlanWeekLoad load = load(plan, 6, List.of());
        load.spread();
        assertThat(plan.changes()).isEmpty();
        assertThat(load.anyFull()).isTrue();
    }

    /** FR-76-38: Give me more time finds the first later dream date that fits, and keeps every date in its place. */
    @Test
    void moreTimeStretchesThePlanUntilItFits() {
        PlanDates plan = plan(dream(TODAY.plusDays(13)), goal("g1", TODAY.plusDays(13), step("s1", TODAY.plusDays(4), 10, null),
                step("s2", TODAY.plusDays(11), 10, "s1", task("t1", TODAY.plusDays(11), 10))));
        PlanWeekLoad load = load(plan, 5, List.of());
        assertThat(load.moreTime()).isTrue();
        assertThat(load.anyFull()).isFalse();
        assertThat(plan.newDreamDate()).isAfter(TODAY.plusDays(13));
        List<DateChange> changes = plan.changes();
        assertThat(dateOf(changes, "s1")).isBefore(dateOf(changes, "s2"));
        assertThat(dateOf(changes, "g1")).isBeforeOrEqualTo(plan.newDreamDate());
    }

    @Test
    void moreTimeChangesNothingWhenNoDateFits() {
        when(lookup.goal(3L)).thenReturn(Goal.builder().id(3L).title("Saved goal").targetDate(TODAY.plusDays(4)).build());
        DraftGoal held = new DraftGoal("g1", 3L, "x", null, null, null, null, false, null, false, false,
                List.of(step("s1", TODAY.plusDays(4), 30, null)), false);
        PlanDates plan = plan(dream(TODAY.plusDays(20)), held);
        assertThat(load(plan, 5, List.of()).moreTime()).isFalse();
        assertThat(plan.changes()).isEmpty();
        assertThat(plan.newDreamDate()).isNull();
        assertThat(load(plan(dream(null), held), 5, List.of()).moreTime()).isFalse();
    }

    /** NFR-76-01: a 100-item plan in under a second. The best of three, so a pause of a busy machine is not read as slow code. */
    @Test
    void aHundredItemPlanIsQuick() {
        assertThat(IntStream.range(0, 3).mapToLong(run -> millisToSpreadAHundredItems()).min().orElseThrow()).isLessThan(1000);
    }

    private long millisToSpreadAHundredItems() {
        DraftStep[] steps = IntStream.range(0, 100).mapToObj(index -> step("s" + index, TODAY.plusDays(4 + index % 10), 6, null))
                .toArray(DraftStep[]::new);
        PlanDates plan = plan(dream(TODAY.plusWeeks(26)), goal("g1", TODAY.plusWeeks(26), steps));
        PlanWeekLoad load = load(plan, 20, List.of());
        long start = System.nanoTime();
        load.spread();
        long millis = (System.nanoTime() - start) / 1_000_000;
        assertThat(plan.changes()).isNotEmpty();
        return millis;
    }

    private PlanWeekLoad load(PlanDates plan, int hours, List<Work> saved) {
        return new PlanWeekLoad(plan, saved, WEEKDAYS, BigDecimal.valueOf(hours));
    }

    private PlanDates plan(Dream dream, DraftGoal goal) {
        return PlanDates.of(dream, content(goal), lookup, TODAY);
    }

    private static PlanDraftContent content(DraftGoal goal) {
        return new PlanDraftContent(List.of(goal), null, null, null, false, null, null, false, null);
    }

    private static Dream dream(LocalDate date) {
        return Dream.builder().id(5L).title("Own a home").targetDate(date).build();
    }

    private static DraftGoal goal(String key, LocalDate date, DraftStep... steps) {
        return new DraftGoal(key, null, "Goal", null, "Done", date, Priority.HIGH, false, null, false, false, List.of(steps), true);
    }

    private static DraftStep step(String key, LocalDate date, double hours, String after, DraftTask... tasks) {
        return new DraftStep(key, null, "Step " + key, null, "Me", date, Priority.LOW, tasks.length > 0, null, null, false, false,
                List.of(tasks), BigDecimal.valueOf(hours), after, null);
    }

    private static DraftTask task(String key, LocalDate date, double hours) {
        return new DraftTask(key, "Task " + key, "Me", date, Priority.LOW, BigDecimal.valueOf(hours), null, false, false, null, null);
    }

    private static LocalDate dateOf(List<DateChange> changes, String key) {
        return changes.stream().filter(change -> key.equals(change.itemKey())).map(DateChange::to).findFirst().orElse(null);
    }
}
