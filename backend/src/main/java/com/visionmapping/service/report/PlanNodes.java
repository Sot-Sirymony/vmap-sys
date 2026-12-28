package com.visionmapping.service.report;

import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.service.report.ManagementReport.BlockerInfo;
import com.visionmapping.service.report.ManagementReport.GoalInfo;
import com.visionmapping.service.report.ManagementReport.HelperInfo;
import com.visionmapping.service.report.ManagementReport.StepInfo;
import com.visionmapping.service.report.ManagementReport.TaskInfo;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * Entities as the values {@link ReportRules} judges: only the fields a report
 * may show (RM-NFR-02). V102 took it out of ManagementReportService, so that
 * the Dashboard judges the same values.
 */
public final class PlanNodes {

    private PlanNodes() {
    }

    public static GoalInfo goal(Goal goal, ZoneId zone) {
        return new GoalInfo(goal.getId(), goal.getCode(), goal.getTitle(), goal.getStatus(), goal.getPriority(),
                orZero(goal.getProgressPercent()), goal.getTargetDate(), day(goal.getCreatedAt(), zone), resting(goal.getDream()));
    }

    public static StepInfo step(VisionStep step) {
        return new StepInfo(step.getId(), step.getTitle(), step.getStatus(), step.getPriority(), orZero(step.getProgressPercent()),
                step.getTargetDate(), step.getGapKind(), resting(step.getGoal().getDream()));
    }

    public static TaskInfo task(TaskItem task, ZoneId zone) {
        return new TaskInfo(task.getId(), task.getTitle(), task.getStatus(), task.getPriority(), orZero(task.getProgressPercent()),
                task.getDueDate(), task.getOwner(), task.getNextAction(), task.getBlockerReason(), day(task.getUpdatedAt(), zone),
                day(task.getCompletedAt(), zone), resting(task.getStep().getGoal().getDream()));
    }

    /** Title, kind, severity, status, solution and helpers only (MR-NFR-02); never conflict or criticism notes. */
    public static BlockerInfo blocker(Obstacle obstacle, List<HelperInfo> helpers, ZoneId zone) {
        String context = "";
        if (obstacle.getRelatedGoal() != null) {
            context = obstacle.getRelatedGoal().getTitle();
        } else if (obstacle.getRelatedDream() != null) {
            context = obstacle.getRelatedDream().getTitle();
        }
        return new BlockerInfo(obstacle.getId(), obstacle.getTitle(), obstacle.getObstacleType(), obstacle.getSeverity(),
                obstacle.getStatus(), obstacle.getSolution(), day(obstacle.getCreatedAt(), zone), context, helpers);
    }

    /** V112 (FR-112-31): true for a paused dream, else null so that a saved report reads as before. */
    @Nullable
    private static Boolean resting(Dream dream) {
        return dream.isResting() ? Boolean.TRUE : null;
    }

    @Nullable
    public static LocalDate day(@Nullable Instant instant, ZoneId zone) {
        return instant == null ? null : instant.atZone(zone).toLocalDate();
    }

    private static BigDecimal orZero(@Nullable BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}
