package com.visionmapping.service.ai;

import com.visionmapping.dto.response.PlanScheduleResponses.DateNotFixed;
import com.visionmapping.service.ai.PlanDates.GoalNode;
import com.visionmapping.service.ai.PlanDates.Node;
import com.visionmapping.service.ai.PlanDates.StepNode;
import com.visionmapping.service.ai.PlanDates.TaskNode;
import com.visionmapping.service.support.WorkDays;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * V76 (FR-76-32, FR-76-33): the dates Suggest dates and Fix all propose, by
 * rules only. It changes the {@link PlanDates} it is given and nothing else.
 */
final class PlanDateFiller {

    static final int MAX_PASSES = 10;
    /** A goal with no date under a dream with no date gets about three months. */
    static final int FALLBACK_DAYS = 90;

    static final String DREAM_PASSED = "Your dream's target date has passed. Choose a new one first.";
    static final String DREAM_FIXED = "Your dream's date is a fixed deadline, and this needs a later date.";
    static final String GOAL_SAVED = "Its goal is already in your plan with an earlier date. Change the goal's date on the Timeline.";
    static final String STEP_SAVED = "Its step is already in your plan with an earlier date. Change the step's date on the Timeline.";

    private final PlanDates plan;
    private final WorkDays workDays;
    private final LocalDate today;
    /** Goals that must reach this day because a step under them cannot be earlier. */
    private final Map<GoalNode, LocalDate> goalFloors = new HashMap<>();

    PlanDateFiller(PlanDates plan, WorkDays workDays) {
        this.plan = plan;
        this.workDays = workDays;
        this.today = plan.today;
    }

    /** Gives every new item without a date one. Dates already set are never changed. */
    void fill() {
        for (GoalNode goal : plan.goals) {
            if (goal.date == null && !goal.saved) {
                if (plan.dreamDate == null) {
                    goal.date = workDays.onOrBefore(today.plusDays(FALLBACK_DAYS));
                } else if (!plan.dreamDate.isBefore(today)) {
                    goal.date = plan.dreamDate;
                }
            }
            fillSteps(goal);
            for (StepNode step : goal.steps) {
                fillTasks(step);
            }
        }
    }

    private void fillSteps(GoalNode goal) {
        LocalDate end = endOf(goal.date);
        List<StepNode> undated = inWaitingOrder(goal).stream().filter(step -> !step.saved && step.date == null).toList();
        if (end.isBefore(today)) {
            return;
        }
        double usual = usual(undated.stream().mapToDouble(step -> step.hours).toArray());
        double left = undated.stream().mapToDouble(step -> weight(step.hours, usual)).sum();
        LocalDate cursor = today;
        for (StepNode step : undated) {
            LocalDate waited = step.waitedDate();
            LocalDate from = waited != null && waited.isAfter(cursor) ? waited : cursor;
            step.date = place(from, end, weight(step.hours, usual) / left);
            left -= weight(step.hours, usual);
            cursor = step.date;
        }
    }

    private void fillTasks(StepNode step) {
        LocalDate end = endOf(step.date != null ? step.date : step.goal.date);
        List<TaskNode> undated = step.tasks.stream().filter(task -> task.date == null).toList();
        if (end.isBefore(today)) {
            return;
        }
        LocalDate opens = step.opens(today);
        LocalDate cursor = opens.isBefore(today) ? today : opens;
        double usual = usual(undated.stream().mapToDouble(task -> task.hours).toArray());
        double left = undated.stream().mapToDouble(task -> weight(task.hours, usual)).sum();
        for (TaskNode task : undated) {
            double weight = weight(task.hours, usual);
            task.date = place(cursor, end, weight / left);
            left -= weight;
            cursor = task.date;
        }
    }

    /** The day a share of the way from one day to another, on a working day, never outside the two when that can be. */
    private LocalDate place(LocalDate from, LocalDate end, double share) {
        if (!from.isBefore(end)) {
            return end;
        }
        LocalDate day = from.plusDays(Math.round(ChronoUnit.DAYS.between(from, end) * share));
        LocalDate before = workDays.onOrBefore(day);
        if (!before.isBefore(from)) {
            return before;
        }
        LocalDate after = workDays.onOrAfter(day);
        return after.isAfter(end) ? day : after;
    }

    private LocalDate endOf(@Nullable LocalDate parent) {
        if (parent != null) {
            return parent;
        }
        return plan.dreamDate != null ? plan.dreamDate : today.plusDays(FALLBACK_DAYS);
    }

    /** The goal's steps in order, each after the step it waits for. */
    private static List<StepNode> inWaitingOrder(GoalNode goal) {
        List<StepNode> ordered = new ArrayList<>();
        Set<StepNode> seen = new HashSet<>();
        for (StepNode step : goal.steps) {
            List<StepNode> chain = new ArrayList<>();
            for (StepNode next = step; next != null && seen.add(next); next = next.waitsFor) {
                chain.add(0, next);
            }
            ordered.addAll(chain);
        }
        return ordered;
    }

    /** An item without hours counts as the usual size of the others; all equal when none has hours. */
    private static double usual(double... hours) {
        return Arrays.stream(hours).filter(value -> value > 0).average().orElse(1);
    }

    static double weight(double hours, double usual) {
        return hours > 0 ? hours : usual;
    }

    /**
     * Fills what is empty, then moves every new date that breaks a rule, parents first, until nothing changes or ten
     * passes. A date moves to its parent's date when it is too late, and to today or the waited step's date when it is
     * too early. Only when both cannot hold does the parent move later: a new goal, then the dream itself.
     */
    void fix() {
        fill();
        for (int pass = 0; pass < MAX_PASSES; pass++) {
            boolean changed = false;
            for (GoalNode goal : plan.goals) {
                changed |= fixGoal(goal);
                for (StepNode step : goal.steps) {
                    changed |= !step.saved && move(step, later(today, step.waitedDate()), goal);
                    for (TaskNode task : step.tasks) {
                        changed |= move(task, today, null);
                    }
                }
            }
            if (!changed) {
                return;
            }
        }
    }

    private boolean fixGoal(GoalNode goal) {
        if (goal.saved || goal.date == null) {
            return false;
        }
        LocalDate floor = goalFloors.getOrDefault(goal, today);
        LocalDate wanted = goal.date.isBefore(floor) ? floor : goal.date;
        if (plan.dreamDate != null && wanted.isAfter(plan.dreamDate)) {
            if (!floor.isAfter(plan.dreamDate)) {
                wanted = plan.dreamDate;
            } else if (!plan.dreamFixed) {
                plan.dreamDate = wanted;
            }
        }
        return set(goal, wanted);
    }

    /** raise: the new goal that may move later when the item cannot be earlier. */
    private boolean move(Node item, LocalDate floor, @Nullable GoalNode raise) {
        if (item.date == null) {
            return false;
        }
        LocalDate latest = plan.latest(item);
        LocalDate wanted = item.date.isBefore(floor) ? floor : item.date;
        if (latest == null || !wanted.isAfter(latest)) {
            return set(item, wanted);
        }
        if (!floor.isAfter(latest)) {
            return set(item, latest);
        }
        if (raise == null || raise.saved || raise.date == null) {
            return false;
        }
        LocalDate known = goalFloors.get(raise);
        goalFloors.put(raise, known == null || floor.isAfter(known) ? floor : known);
        // Both dates are set, whichever of them changes.
        boolean goalMoved = set(raise, goalFloors.get(raise));
        boolean itemMoved = set(item, floor);
        return goalMoved || itemMoved;
    }

    private static boolean set(Node item, LocalDate date) {
        boolean changes = !date.equals(item.date);
        item.date = date;
        return changes;
    }

    private static LocalDate later(LocalDate day, @Nullable LocalDate other) {
        return other != null && other.isAfter(day) ? other : day;
    }

    /** The new items that still have no date or still break a rule, each with why. */
    List<DateNotFixed> notFixed() {
        List<DateNotFixed> left = new ArrayList<>();
        for (Node item : plan.newItems()) {
            LocalDate latest = plan.latest(item);
            LocalDate floor = item instanceof StepNode step ? later(today, step.waitedDate()) : today;
            boolean wrong = item.date == null || item.date.isBefore(floor) || latest != null && item.date.isAfter(latest);
            if (wrong) {
                left.add(new DateNotFixed(item.type, item.key, item.title, reason(item)));
            }
        }
        return left;
    }

    private String reason(Node item) {
        if (item instanceof TaskNode task && task.step.saved && task.step.date != null) {
            return STEP_SAVED;
        }
        if (!(item instanceof GoalNode) && PlanDates.stepOf(item).goal.saved && PlanDates.stepOf(item).goal.date != null) {
            return GOAL_SAVED;
        }
        return plan.dreamFixed ? DREAM_FIXED : DREAM_PASSED;
    }
}
