package com.visionmapping.service;

import com.visionmapping.entity.BaseAuditableEntity;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.support.CycleTimeCalculator;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V82 (FR-82-10): how big a problem a goal or step is, before a review starts.
 * Big: more than 10 open items or more than 40 estimated hours open. New: the
 * goal or step was created in the last 30 days and nothing in it is finished.
 * Stuck: an open item is blocked, overdue by more than 14 days, or one of its
 * steps' cycle time doubled (as the V32 rule). Otherwise Small. Read only.
 */
@Component
@RequiredArgsConstructor
public class StreamlineSizeCheck {

    public static final String BIG = "BIG";
    public static final String NEW = "NEW";
    public static final String STUCK = "STUCK";
    public static final String SMALL = "SMALL";

    static final int BIG_ITEMS = 10;
    static final BigDecimal BIG_HOURS = BigDecimal.valueOf(40);
    static final int NEW_DAYS = 30;
    static final int OVERDUE_DAYS = 14;

    private final Clock personClock;
    private final com.visionmapping.repository.VisionStepRepository stepRepository;
    private final com.visionmapping.repository.TaskItemRepository taskRepository;

    /** FR-82-12: the size words of a rule card or an AI pick, from the anchor's type and id. */
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<String> sizesOf(String anchorType, Long anchorId, Long userId) {
        if ("GOAL".equals(anchorType)) {
            List<VisionStep> steps = stepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(anchorId, userId);
            if (steps.isEmpty()) {
                return List.of(SMALL);
            }
            List<TaskItem> tasks = new ArrayList<>();
            steps.forEach(item -> tasks.addAll(taskRepository.findByStep_IdAndUser_IdAndArchivedFalse(item.getId(), userId)));
            return size(steps.get(0).getGoal(), null, steps, tasks).sizes();
        }
        List<TaskItem> tasks = taskRepository.findByStep_IdAndUser_IdAndArchivedFalse(anchorId, userId);
        VisionStep step = stepRepository.findById(anchorId).orElse(null);
        return step == null ? List.of(SMALL) : size(null, step, List.of(), tasks).sizes();
    }

    /** The sizes, in order (never empty), and one reason for each size that is not Small. */
    public record Size(List<String> sizes, List<String> reasons) {
        public Size {
            sizes = com.visionmapping.util.Copies.list(sizes);
            reasons = com.visionmapping.util.Copies.list(reasons);
        }

        /** Big, New or Stuck: worth boiling it down first (FR-82-11). */
        public boolean worthBoilingDown() {
            return !sizes.contains(SMALL);
        }
    }

    /** The size of a goal (its steps and their tasks) or a step (its tasks); archived items are already left out. */
    public Size size(@Nullable Goal goal, @Nullable VisionStep step, List<VisionStep> steps, List<TaskItem> tasks) {
        List<String> sizes = new ArrayList<>();
        List<String> reasons = new ArrayList<>();
        Set<Long> stepsWithTasks = tasks.stream().map(task -> task.getStep().getId()).collect(Collectors.toSet());
        List<VisionStep> openSteps = steps.stream().filter(item -> open(item.getStatus())).toList();
        List<TaskItem> openTasks = tasks.stream().filter(item -> open(item.getStatus())).toList();

        int openItems = openSteps.size() + openTasks.size();
        BigDecimal hours = openTasks.stream().map(TaskItem::getEstimatedHours).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
        for (VisionStep item : openSteps) {
            if (!stepsWithTasks.contains(item.getId()) && item.getEstimatedHours() != null) {
                hours = hours.add(item.getEstimatedHours());
            }
        }
        if (openItems > BIG_ITEMS || hours.compareTo(BIG_HOURS) > 0) {
            sizes.add(BIG);
            reasons.add(openItems > BIG_ITEMS ? openItems + " open items" : hours.stripTrailingZeros().toPlainString() + " hours of open work");
        }

        BaseAuditableEntity anchor = goal != null ? goal : step;
        Instant now = Instant.now(personClock);
        boolean recent = anchor != null && anchor.getCreatedAt() != null
                && anchor.getCreatedAt().isAfter(now.minus(Duration.ofDays(NEW_DAYS)));
        boolean anyDone = steps.stream().anyMatch(item -> item.getStatus() == WorkStatus.COMPLETED)
                || tasks.stream().anyMatch(item -> item.getStatus() == WorkStatus.COMPLETED);
        if (recent && !anyDone) {
            sizes.add(NEW);
            reasons.add("Started in the last " + NEW_DAYS + " days, nothing finished yet");
        }

        String stuck = stuck(openSteps, openTasks, goal != null ? steps : List.of(step), tasks, now);
        if (stuck != null) {
            sizes.add(STUCK);
            reasons.add(stuck);
        }
        if (sizes.isEmpty()) {
            sizes.add(SMALL);
        }
        return new Size(sizes, reasons);
    }

    @Nullable
    private String stuck(List<VisionStep> openSteps, List<TaskItem> openTasks, List<VisionStep> scopeSteps, List<TaskItem> tasks, Instant now) {
        long blocked = openSteps.stream().filter(item -> item.getStatus() == WorkStatus.BLOCKED).count()
                + openTasks.stream().filter(item -> item.getStatus() == WorkStatus.BLOCKED).count();
        if (blocked > 0) {
            return blocked == 1 ? "1 item is blocked" : blocked + " items are blocked";
        }
        LocalDate late = LocalDate.now(personClock).minusDays(OVERDUE_DAYS);
        long overdue = openSteps.stream().filter(item -> item.getTargetDate() != null && item.getTargetDate().isBefore(late)).count()
                + openTasks.stream().filter(item -> item.getDueDate() != null && item.getDueDate().isBefore(late)).count();
        if (overdue > 0) {
            return (overdue == 1 ? "1 item is" : overdue + " items are") + " overdue by more than " + OVERDUE_DAYS + " days";
        }
        Instant recentFrom = now.minus(Duration.ofDays(CycleTimeCalculator.WINDOW_DAYS));
        Instant earlierFrom = recentFrom.minus(Duration.ofDays(CycleTimeCalculator.WINDOW_DAYS));
        for (VisionStep item : scopeSteps) {
            List<TaskItem> done = tasks.stream().filter(task -> task.getStep().getId().equals(item.getId()) && task.cycleTimeDays() != null
                    && !task.getCompletedAt().isBefore(earlierFrom)).toList();
            BigDecimal recentDays = CycleTimeCalculator.median(done.stream().filter(task -> !task.getCompletedAt().isBefore(recentFrom))
                    .map(TaskItem::cycleTimeDays).toList());
            BigDecimal earlierDays = CycleTimeCalculator.median(done.stream().filter(task -> task.getCompletedAt().isBefore(recentFrom))
                    .map(TaskItem::cycleTimeDays).toList());
            if (recentDays != null && earlierDays != null && earlierDays.signum() > 0
                    && recentDays.compareTo(earlierDays.multiply(BigDecimal.valueOf(2))) >= 0) {
                return "Tasks now take twice as long as before";
            }
        }
        return null;
    }

    private static boolean open(@Nullable WorkStatus status) {
        return status != WorkStatus.COMPLETED;
    }
}
