package com.visionmapping.service.ai;

import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanDraftContent.DraftGoal;
import com.visionmapping.dto.request.PlanDraftContent.DraftStep;
import com.visionmapping.dto.request.PlanDraftContent.DraftTask;
import com.visionmapping.dto.response.PlanScheduleResponses.DateChange;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * V76 Phase 3: a draft's dates as a small tree the date rules can work on
 * without the database: the dream, its goals, their steps and the steps' new
 * tasks. Items already in the plan are anchors: their dates are read, never
 * moved. Every node remembers the date it came with, so {@link #changes} is
 * what the participant would see change.
 */
final class PlanDates {

    /** A dated item. A saved one never moves. */
    static class Node {
        final String type;
        @Nullable
        final String key;
        @Nullable
        final String title;
        final boolean saved;
        @Nullable
        final LocalDate original;
        @Nullable
        LocalDate date;

        Node(String type, @Nullable String key, @Nullable String title, boolean saved, @Nullable LocalDate date) {
            this.type = type;
            this.key = key;
            this.title = title;
            this.saved = saved;
            this.original = date;
            this.date = date;
        }

        boolean moved() {
            return date != null && !date.equals(original);
        }
    }

    static final class GoalNode extends Node {
        final List<StepNode> steps = new ArrayList<>();

        GoalNode(@Nullable String key, @Nullable String title, boolean saved, @Nullable LocalDate date) {
            super("GOAL", key, title, saved, date);
        }
    }

    static final class StepNode extends Node {
        final GoalNode goal;
        final double hours;
        @Nullable
        final LocalDate start;
        /** The id of a step already in the plan. */
        @Nullable
        Long existingId;
        final List<TaskNode> tasks = new ArrayList<>();
        /** The step of this draft it starts after, or the date of the saved one. */
        @Nullable
        StepNode waitsFor;
        @Nullable
        LocalDate waitsForSaved;

        StepNode(GoalNode goal, @Nullable String key, @Nullable String title, boolean saved, @Nullable LocalDate date, double hours,
                 @Nullable LocalDate start) {
            super("STEP", key, title, saved, date);
            this.goal = goal;
            this.hours = hours;
            this.start = start;
        }

        Optional<Long> savedId() {
            return Optional.ofNullable(existingId);
        }

        /** The date of the step it waits for, when that has one. */
        @Nullable
        LocalDate waitedDate() {
            return waitsFor != null ? waitsFor.date : waitsForSaved;
        }

        /** D-76-6: its start date, or the later of today and the date of the step it waits for. */
        LocalDate opens(LocalDate today) {
            LocalDate waited = waitedDate();
            if (start != null) {
                return start;
            }
            return waited != null && waited.isAfter(today) ? waited : today;
        }
    }

    static final class TaskNode extends Node {
        final StepNode step;
        final double hours;

        TaskNode(StepNode step, DraftTask task) {
            super("TASK", task.key(), task.title(), false, task.dueDate());
            this.step = step;
            this.hours = hours(task.estimatedHours());
        }
    }

    final LocalDate today;
    final boolean dreamFixed;
    @Nullable
    final LocalDate dreamOriginal;
    @Nullable
    LocalDate dreamDate;
    final List<GoalNode> goals = new ArrayList<>();

    private PlanDates(Dream dream, LocalDate today) {
        this.today = today;
        this.dreamDate = dream.getTargetDate();
        this.dreamOriginal = dream.getTargetDate();
        this.dreamFixed = dream.getScheduleMode() == ScheduleMode.TOP_DOWN_FIXED;
    }

    /** Reads the draft; saved goals and steps come through the scoped lookup, so another user's id answers 404. */
    static PlanDates of(Dream dream, PlanDraftContent content, EntityLookup lookup, LocalDate today) {
        PlanDates plan = new PlanDates(dream, today);
        for (DraftGoal draftGoal : Optional.ofNullable(content.goals()).orElse(List.of())) {
            Goal savedGoal = draftGoal.existingId() == null ? null : lookup.goal(draftGoal.existingId());
            GoalNode goal = savedGoal == null ? new GoalNode(draftGoal.key(), draftGoal.title(), false, draftGoal.targetDate())
                    : new GoalNode(draftGoal.key(), savedGoal.getTitle(), true, savedGoal.getTargetDate());
            plan.goals.add(goal);
            List<DraftStep> steps = Optional.ofNullable(draftGoal.steps()).orElse(List.of());
            Map<String, StepNode> byKey = new HashMap<>();
            for (DraftStep draftStep : steps) {
                StepNode step = stepNode(goal, draftStep, lookup);
                goal.steps.add(step);
                byKey.putIfAbsent(String.valueOf(draftStep.key()), step);
                Optional.ofNullable(draftStep.tasks()).orElse(List.of()).forEach(task -> step.tasks.add(new TaskNode(step, task)));
            }
            for (int index = 0; index < steps.size(); index++) {
                String waits = steps.get(index).startsAfterKey();
                StepNode step = goal.steps.get(index);
                step.waitsFor = waits == null ? null : byKey.get(waits);
                step.waitsForSaved = PlanRuleService.savedStepId(waits).map(id -> lookup.step(id).getTargetDate()).orElse(null);
            }
        }
        return plan;
    }

    private static StepNode stepNode(GoalNode goal, DraftStep draft, EntityLookup lookup) {
        if (draft.existingId() == null) {
            return new StepNode(goal, draft.key(), draft.title(), false, draft.targetDate(), hours(draft.estimatedHours()), null);
        }
        VisionStep saved = lookup.step(draft.existingId());
        StepNode step = new StepNode(goal, draft.key(), saved.getTitle(), true, saved.getTargetDate(), 0, saved.getStartDate());
        step.existingId = saved.getId();
        return step;
    }

    Stream<StepNode> steps() {
        return goals.stream().flatMap(goal -> goal.steps.stream());
    }

    /** Every new item, parents first, in plan order. */
    List<Node> newItems() {
        List<Node> items = new ArrayList<>();
        for (GoalNode goal : goals) {
            items.add(goal);
            for (StepNode step : goal.steps) {
                items.add(step);
                items.addAll(step.tasks);
            }
        }
        return items.stream().filter(item -> !item.saved).toList();
    }

    /** The new work with an amount of hours: tasks, and new steps without tasks, so nothing counts twice. */
    List<Node> work() {
        return newItems().stream().filter(item -> item instanceof TaskNode || item instanceof StepNode step && step.tasks.isEmpty()).toList();
    }

    static double hoursOf(Node item) {
        if (item instanceof TaskNode task) {
            return task.hours;
        }
        return item instanceof StepNode step ? step.hours : 0;
    }

    static StepNode stepOf(Node item) {
        return item instanceof TaskNode task ? task.step : (StepNode) item;
    }

    /** The latest day an item may have: its step's, goal's or dream's date; null when none has one. */
    @Nullable
    LocalDate latest(Node item) {
        if (item instanceof TaskNode task) {
            return task.step.date != null ? task.step.date : latest(task.step);
        }
        if (item instanceof StepNode step) {
            return step.goal.date != null ? step.goal.date : dreamDate;
        }
        return dreamDate;
    }

    /** What would change, old and new, in plan order. */
    List<DateChange> changes() {
        return newItems().stream().filter(Node::moved).map(item -> {
            StepNode step = item instanceof GoalNode ? null : stepOf(item);
            GoalNode goal = step == null ? (GoalNode) item : step.goal;
            return new DateChange(item.type, item.key, goal.key, item instanceof TaskNode && step != null ? step.key : null,
                    item.title, item.original, item.date);
        }).toList();
    }

    @Nullable
    LocalDate newDreamDate() {
        return dreamDate == null || dreamDate.equals(dreamOriginal) ? null : dreamDate;
    }

    private static double hours(@Nullable BigDecimal value) {
        return value == null ? 0 : value.doubleValue();
    }
}
