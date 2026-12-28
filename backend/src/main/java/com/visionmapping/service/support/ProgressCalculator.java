package com.visionmapping.service.support;

import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.ProgressRollup;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Objects;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * CLAUDE.md Core Business Rules 10 and 11. Owns the one progress rule the whole method depends on: a parent's progress
 * is the average of its unarchived children, and a parent auto-completes once
 * every child is complete. Recalculating a step rolls the change up into its
 * goal, so callers only need to nudge the level they changed.
 *
 * <p>V38.6: a step or goal with no unarchived children keeps the progress the
 * user typed for it, instead of falling to 0. With children, progress always
 * follows them: the manual override now only lets a goal or step be marked
 * Completed before its children are (CLAUDE.md Rule 8), it no longer freezes
 * the progress.
 *
 * <p>V38.13: a step or goal marked with a custom progress keeps its typed
 * value even with children; its own parent still averages that value.
 */
@Component
public class ProgressCalculator {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100).setScale(2, RoundingMode.HALF_UP);

    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    /** V38.9: helper actions follow the tasks and steps; null in unit tests that do not need it. */
    @Nullable
    private final PlanActionSync planActionSync;
    /** V52: stamps when a step completes through its tasks. */
    private final Clock clock;

    public ProgressCalculator(VisionStepRepository visionStepRepository, TaskItemRepository taskItemRepository) {
        this(visionStepRepository, taskItemRepository, null, Clock.systemDefaultZone());
    }

    @org.springframework.beans.factory.annotation.Autowired
    public ProgressCalculator(VisionStepRepository visionStepRepository, TaskItemRepository taskItemRepository,
                              @Nullable PlanActionSync planActionSync, Clock clock) {
        this.visionStepRepository = visionStepRepository;
        this.taskItemRepository = taskItemRepository;
        this.planActionSync = planActionSync;
        this.clock = clock;
    }

    public void recalculateStep(VisionStep step) {
        Objects.requireNonNull(step, "step");
        ProgressRollup tasks = taskItemRepository.rollUpForStep(step.getId(), step.getUser().getId());
        if (!tasks.isEmpty()) {
            step.applyRollup(average(tasks), tasks.allComplete(), clock);
        }
        if (planActionSync != null) {
            planActionSync.afterStepChanged(step.getId());
        }
        recalculateGoal(step.getGoal());
    }

    /**
     * The other half of Rule 11: a Completed step that had nothing left to do
     * is In progress again once unfinished tasks arrive in it ({@code opened}
     * of them were added, moved in or reopened just now), and so is its goal
     * when this was its only open step. A step or goal that was completed
     * although other work under it was open was completed on purpose, and stays.
     */
    public void recalculateStepAfterOpening(VisionStep step, long opened) {
        Objects.requireNonNull(step, "step");
        if (opened > 0 && step.getStatus() == WorkStatus.COMPLETED) {
            long open = taskItemRepository.rollUpForStep(step.getId(), step.getUser().getId()).openCount();
            if (open > 0 && open <= opened) {
                step.changeStatus(WorkStatus.IN_PROGRESS, clock);
                reopenGoal(step.getGoal(), 1);
            }
        }
        recalculateStep(step);
    }

    /** The same for a goal: {@code opened} unfinished steps were added, moved in or reopened under it just now. */
    public void recalculateGoalAfterOpening(Goal goal, long opened) {
        Objects.requireNonNull(goal, "goal");
        reopenGoal(goal, opened);
        recalculateGoal(goal);
    }

    private void reopenGoal(Goal goal, long opened) {
        if (opened > 0 && goal.getStatus() == WorkStatus.COMPLETED) {
            long open = visionStepRepository.rollUpForGoal(goal.getId(), goal.getUser().getId()).openCount();
            if (open > 0 && open <= opened) {
                goal.changeStatus(WorkStatus.IN_PROGRESS);
            }
        }
    }

    public void recalculateGoal(Goal goal) {
        Objects.requireNonNull(goal, "goal");
        ProgressRollup steps = visionStepRepository.rollUpForGoal(goal.getId(), goal.getUser().getId());
        if (!steps.isEmpty()) {
            goal.applyRollup(average(steps), steps.allComplete());
        }
        if (planActionSync != null) {
            planActionSync.afterGoalChanged(goal.getId());
        }
    }

    /**
     * V102 (FR-102-07): works out progress again after records were archived or
     * restored. Unlike the methods above it never completes a step or goal:
     * nothing was finished, and Undo must find the status as it was.
     */
    public void refreshAfterArchiveChange(Collection<VisionStep> steps, Collection<Goal> goals) {
        for (VisionStep step : steps) {
            ProgressRollup tasks = taskItemRepository.rollUpForStep(step.getId(), step.getUser().getId());
            if (!tasks.isEmpty()) {
                step.applyRollup(average(tasks), false, clock);
            }
            if (planActionSync != null) {
                planActionSync.afterStepChanged(step.getId());
            }
        }
        for (Goal goal : goals) {
            ProgressRollup children = visionStepRepository.rollUpForGoal(goal.getId(), goal.getUser().getId());
            if (!children.isEmpty()) {
                goal.applyRollup(average(children), false);
            }
            if (planActionSync != null) {
                planActionSync.afterGoalChanged(goal.getId());
            }
        }
    }

    /** Same rounding the per-row version used: one division at scale 2, HALF_UP. */
    public BigDecimal average(ProgressRollup rollup) {
        Objects.requireNonNull(rollup, "rollup");
        if (rollup.isEmpty()) {
            return ZERO;
        }
        return rollup.progressSum().divide(BigDecimal.valueOf(rollup.childCount()), 2, RoundingMode.HALF_UP);
    }

    /**
     * CLAUDE.md Core Business Rule 9: overdue means due before today and not
     * Completed. A task with no due date (possible via Excel import) is never overdue.
     */
    public boolean isOverdue(TaskItem task, LocalDate today) {
        Objects.requireNonNull(task, "task");
        Objects.requireNonNull(today, "today");
        return task.getDueDate() != null
                && task.getDueDate().isBefore(today)
                && task.getStatus() != WorkStatus.COMPLETED;
    }

    public BigDecimal normalizeProgress(@Nullable BigDecimal value) {
        if (value == null) {
            return ZERO;
        }
        if (value.compareTo(BigDecimal.ZERO) < 0 || value.compareTo(ONE_HUNDRED) > 0) {
            throw new BusinessRuleException("Progress percent must be between 0 and 100.");
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
