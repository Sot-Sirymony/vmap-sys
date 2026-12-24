package com.visionmapping.service.report;

import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.service.report.ManagementReport.BlockerInfo;
import com.visionmapping.service.report.ManagementReport.DreamInfo;
import com.visionmapping.service.report.ManagementReport.GoalNode;
import com.visionmapping.service.report.ManagementReport.StepNode;
import com.visionmapping.service.report.ManagementReport.TaskNode;
import com.visionmapping.service.report.ReportRules.Health;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * V102 (FR-102-12, BO-102-3): what is late, blocked, at risk and off track in
 * a plan, judged by {@link ReportRules} on the same values as the Management
 * report, so the Dashboard and the report never disagree. Takes the user's
 * unarchived records; costs no query.
 *
 * @param lateTasks         tasks past their due date and not Completed
 * @param blockedTasks      tasks with the status Blocked
 * @param blockedSteps      steps with an open Critical obstacle, on them or on one of their tasks
 * @param goalsByHealth     how many goals have each health
 * @param criticalObstacles every open Critical obstacle, also one that is not on a step yet
 */
public record PlanSignals(List<TaskItem> lateTasks, List<TaskItem> blockedTasks, List<BlockedStep> blockedSteps,
                          Map<Health, Long> goalsByHealth, List<Obstacle> criticalObstacles) {

    /** A step held up, and the title of the first Critical obstacle on it. */
    public record BlockedStep(VisionStep step, String obstacle) {
    }

    public PlanSignals {
        lateTasks = Copies.list(lateTasks);
        blockedTasks = Copies.list(blockedTasks);
        blockedSteps = Copies.list(blockedSteps);
        goalsByHealth = Copies.map(goalsByHealth);
        criticalObstacles = Copies.list(criticalObstacles);
    }

    public long goals(Health health) {
        return goalsByHealth.getOrDefault(health, 0L);
    }

    public static PlanSignals of(List<Goal> goals, List<VisionStep> steps, List<TaskItem> tasks, List<Obstacle> obstacles,
                                 LocalDate today, ZoneId zone) {
        Map<Long, List<BlockerInfo>> onTask = new HashMap<>();
        Map<Long, List<BlockerInfo>> onStep = new HashMap<>();
        List<Obstacle> critical = new ArrayList<>();
        for (Obstacle obstacle : obstacles) {
            if (!ReportRules.isOpen(obstacle)) {
                continue;
            }
            if (obstacle.getSeverity() == Severity.CRITICAL) {
                critical.add(obstacle);
            }
            BlockerInfo blocker = PlanNodes.blocker(obstacle, List.of(), zone);
            if (obstacle.getRelatedTask() != null) {
                onTask.computeIfAbsent(obstacle.getRelatedTask().getId(), id -> new ArrayList<>()).add(blocker);
            } else if (obstacle.getRelatedStep() != null) {
                onStep.computeIfAbsent(obstacle.getRelatedStep().getId(), id -> new ArrayList<>()).add(blocker);
            }
        }
        // As in the report: nothing under an archived dream counts.
        List<Goal> open = goals.stream().filter(goal -> !goal.getDream().isArchived()).toList();
        Set<Long> goalIds = open.stream().map(Goal::getId).collect(Collectors.toSet());
        Set<Long> stepIds = new HashSet<>();
        Map<Long, List<VisionStep>> stepsByGoal = new HashMap<>();
        for (VisionStep step : steps) {
            if (goalIds.contains(step.getGoal().getId())) {
                stepIds.add(step.getId());
                stepsByGoal.computeIfAbsent(step.getGoal().getId(), id -> new ArrayList<>()).add(step);
            }
        }
        Map<Long, List<TaskItem>> tasksByStep = tasks.stream().filter(task -> stepIds.contains(task.getStep().getId()))
                .collect(Collectors.groupingBy(task -> task.getStep().getId()));

        List<TaskItem> late = new ArrayList<>();
        List<TaskItem> blockedTasks = new ArrayList<>();
        List<BlockedStep> blockedSteps = new ArrayList<>();
        Map<Health, Long> health = new EnumMap<>(Health.class);
        for (Goal goal : open) {
            List<StepNode> nodes = new ArrayList<>();
            for (VisionStep step : stepsByGoal.getOrDefault(goal.getId(), List.of())) {
                List<TaskNode> taskNodes = new ArrayList<>();
                for (TaskItem task : tasksByStep.getOrDefault(step.getId(), List.of())) {
                    TaskNode node = new TaskNode(PlanNodes.task(task, zone), onTask.getOrDefault(task.getId(), List.of()));
                    taskNodes.add(node);
                    if (ReportRules.isOverdue(node.task(), today)) {
                        late.add(task);
                    }
                    if (ReportRules.isBlocked(node.task())) {
                        blockedTasks.add(task);
                    }
                }
                StepNode node = new StepNode(PlanNodes.step(step), taskNodes, onStep.getOrDefault(step.getId(), List.of()), false);
                nodes.add(node);
                ReportRules.criticalOn(node).ifPresent(blocker -> blockedSteps.add(new BlockedStep(step, blocker.title())));
            }
            DreamInfo dream = new DreamInfo(goal.getDream().getId(), "");
            health.merge(ReportRules.health(GoalNode.assessed(PlanNodes.goal(goal, zone), dream, nodes, today), today), 1L, Long::sum);
        }
        return new PlanSignals(late, blockedTasks, blockedSteps, health, critical);
    }
}
