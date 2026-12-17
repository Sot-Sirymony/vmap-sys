package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** V68 (GM-FR-03, GM-FR-07, GM-FR-08): This week's plan, Tasks done % and partner stage history. */
public final class WeekPlanResponses {

    private WeekPlanResponses() {
    }

    /** PLANNED: its planned week is this week. DUE: no planned week, and it is due this week (D-68-1). */
    public record WeekPlanTask(Long id, String code, String title, LocalDate dueDate, WorkStatus status, String reason,
            Long stepId, String stepTitle, Long goalId, String goalTitle, Long dreamId, String dreamTitle) {
    }

    public record PlannedStep(Long id, String code, String title, String goalTitle, String status) {
    }

    /** D-68-2, BR-68-2: the percent is null, never 0, when nothing is planned. */
    public record TasksDone(int planned, int done, Integer percent) {
    }

    public record WeekPlanResponse(LocalDate weekStart, LocalDate weekEnd, LocalDate thisWeek, TasksDone tasksDone,
            List<WeekPlanTask> tasks, List<PlannedStep> steps) {
        public WeekPlanResponse {
            tasks = Copies.list(tasks);
            steps = Copies.list(steps);
        }
    }

    /** D-68-3: one stage change, shown only when the stage moved. */
    public record StageChange(Long partnerId, String partnerName, String fromStage, String toStage, Instant changedAt) {
    }

    /** GM-FR-07: newest first; since is the day stage changes started to be recorded. */
    public record StageHistoryResponse(List<StageChange> changes, LocalDate since) {
        public StageHistoryResponse {
            changes = Copies.list(changes);
        }
    }
}
