package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;

/** FR-67: everything the Today page shows, in one request. */
public record DailyPlanResponse(
        LocalDate date,
        List<Item> items,
        AttitudeCheckInResponse attitude,
        List<HabitResponse> habits,
        boolean weeklyReviewDue,
        LocalDate lastWeeklyReviewDate,
        long undatedStepCount,
        // V32 (D-32-9, SF-FR-12): Streamline "Remind me" items due today.
        List<StreamlineReminder> streamlineReminders,
        // V52 (FR-52-04, FR-52-22): items split into late (oldest first) and due on the date (most important first).
        List<Item> late,
        List<Item> dueToday,
        // V52: steps and tasks completed on the date, earliest first.
        List<Item> doneToday,
        // V52 (FR-52-16): the first open item due after the date, or null.
        Item nextDue,
        // V52 (FR-52-18): the date's Daily review, or null while the day is not closed.
        Long dailyReviewId,
        // V55 (FR-55-03): the groups in motion. Each item is in one group only: Focus, Stuck,
        // Waiting, Late, Due today, In progress, Coming up. Late and dueToday above no longer hold
        // Focus, Stuck or Waiting items (BR-55-05); `items` stays every item due, as before.
        Groups groups,
        // V55 (FR-55-08): the day's load.
        Load load,
        // V55 (FR-55-11): Monday to Sunday of the date's week.
        List<WeekDay> week,
        // V55 (FR-55-06, BR-55-13): whether a Focus was saved for the date, and yesterday's unfinished Focus items.
        boolean focusPlanned,
        List<ItemRef> yesterdayFocus,
        // V71 (FR-71-09): whole days from the user's last plan activity (a step, task or
        // check-in change, as ActivityService reads it) to the date; 0 when there was some that day.
        long daysSinceActivity,
        // V81 (FR-81-22, D-81-3): this week's top three, chosen in last week's finished weekly review; empty without one.
        List<ReviewResponse.ReviewTopItemResponse> weekTopItems,
        // V108 (FR-108-07): the focus written in that same review, for this week; null without one.
        String weekFocus,
        // V111 (FR-111-15, FR-111-16): the open work due on the date itself, with its hours.
        DayHours dayHours,
        // V111 (FR-111-14, FR-111-17): the same for each of the seven days after the date, for the strip and Pick a day.
        List<DayHours> comingDays,
        // V112 (FR-112-30): dreams that are paused, so Today can say so in one quiet line.
        long pausedDreamCount,
        // V130 (FR-130-07): done items left out of doneToday by a compact answer; 0 when all are there.
        int doneTodayMore
) {

    /** V130 (D-130-3): how many done items a compact answer holds before "Show all". */
    public static final int DONE_SHOWN = 20;

    public DailyPlanResponse {
        items = Copies.list(items);
        habits = Copies.list(habits);
        streamlineReminders = Copies.list(streamlineReminders);
        late = Copies.list(late);
        dueToday = Copies.list(dueToday);
        doneToday = Copies.list(doneToday);
        week = Copies.list(week);
        yesterdayFocus = Copies.list(yesterdayFocus);
        weekTopItems = Copies.list(weekTopItems);
        comingDays = Copies.list(comingDays);
    }

    /** V130 (FR-130-26): the same plan with these two private texts, or with neither for the cache. */
    public DailyPlanResponse withPrivate(AttitudeCheckInResponse mood, String focus) {
        return new DailyPlanResponse(date, items, mood, habits, weeklyReviewDue, lastWeeklyReviewDate,
                undatedStepCount, streamlineReminders, late, dueToday, doneToday, nextDue, dailyReviewId, groups, load, week,
                focusPlanned, yesterdayFocus, daysSinceActivity, weekTopItems, focus, dayHours, comingDays,
                pausedDreamCount, doneTodayMore);
    }

    /**
     * V130 (FR-130-07): each item once. {@code items} repeats what late, dueToday and groups hold, so it is left
     * out; unless all are asked for, doneToday holds the first {@link #DONE_SHOWN} and counts the rest.
     */
    public DailyPlanResponse compact(boolean allDone) {
        List<Item> done = allDone || doneToday.size() <= DONE_SHOWN ? doneToday : doneToday.subList(0, DONE_SHOWN);
        return new DailyPlanResponse(date, List.of(), attitude, habits, weeklyReviewDue, lastWeeklyReviewDate,
                undatedStepCount, streamlineReminders, late, dueToday, done, nextDue, dailyReviewId, groups, load, week,
                focusPlanned, yesterdayFocus, daysSinceActivity, weekTopItems, weekFocus, dayHours, comingDays,
                pausedDreamCount, doneToday.size() - done.size());
    }

    /** V55 (FR-55-03): the groups beyond Late, Due today and Done today, plus Focus's done count. */
    public record Groups(List<Item> focus, int focusDone, int focusTotal, List<Item> stuck, List<Item> waiting,
                         List<Item> inProgress, List<Item> comingUp) {

        public Groups {
            focus = Copies.list(focus);
            stuck = Copies.list(stuck);
            waiting = Copies.list(waiting);
            inProgress = Copies.list(inProgress);
            comingUp = Copies.list(comingUp);
        }
    }

    /**
     * V55 (FR-55-08): estimated hours of Focus, Late and Due today (not Stuck or
     * Waiting); how many of them have no estimate; and the daily share of the
     * user's hours a week (hours ÷ 5, Q-55-3), or null when none is set.
     */
    public record Load(java.math.BigDecimal plannedHours, int unestimated, java.math.BigDecimal dailyHours) {
    }

    /**
     * V111 (FR-111-14 to FR-111-17): the open items due on one day, their estimated hours, how many have no estimate,
     * and whether the person works on that day of the week.
     */
    public record DayHours(LocalDate date, int due, java.math.BigDecimal plannedHours, int unestimated, boolean workDay) {
    }

    /**
     * V55 (FR-55-11): one day of the week strip: what was done, and whether the day was closed.
     * V111 (FR-111-14): and, for a day after the plan's date, how many open items are due.
     */
    public record WeekDay(LocalDate date, int done, boolean closed, List<ItemRef> items, int due) {

        public WeekDay {
            items = Copies.list(items);
        }
    }

    /** A step or task by reference, with its title. */
    public record ItemRef(Kind kind, Long id, String title) {
    }

    /**
     * V55: what a row needs beyond the basics. Hours and the dream's why for
     * every row; the start date for In progress; the blocker, helper counts and
     * obstacle for Stuck; the next action and earliest follow-up for Waiting.
     */
    public record Details(java.math.BigDecimal estimatedHours, LocalDate startedOn, String blockerReason, String nextAction,
                          int helpers, int helpersAsked, Long obstacleId, LocalDate followUpDate, Long followUpMessageId,
                          String dreamWhy, Long stepId) {
    }

    /** V32 (D-32-9): one Streamline "Remind me" item due today. */
    public record StreamlineReminder(Kind kind, Long id, String code, String title,
                                     com.visionmapping.entity.enums.RepeatCadence cadence) {
    }


    public enum Kind {
        STEP,
        TASK
    }

    public record Item(
            Kind kind,
            Long id,
            String code,
            String title,
            String owner,
            Priority priority,
            LocalDate dueDate,
            WorkStatus status,
            boolean overdue,
            Long dreamId,
            String dreamTitle,
            // V52 (FR-52-06): what Undo puts back after a tick.
            java.math.BigDecimal progressPercent,
            // V55: the row's extra facts; null on a done item.
            Details details,
            // V111 (FR-111-09): the week the person planned it for, or null, and whether that is the week of the date.
            LocalDate plannedWeek,
            boolean plannedThisWeek,
            // V112 (FR-112-17): the goal, so Catch up can group late items.
            Long goalId,
            String goalTitle
    ) {

        public Item withDetails(Details next) {
            return new Item(kind, id, code, title, owner, priority, dueDate, status, overdue, dreamId, dreamTitle, progressPercent, next,
                    plannedWeek, plannedThisWeek, goalId, goalTitle);
        }
    }
}
