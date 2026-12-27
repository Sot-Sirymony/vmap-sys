package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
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

    /** V111 (FR-111-20): a row like a task's. With tasks its progress stands there; without them it can be ticked. */
    public record PlannedStep(Long id, String code, String title, String goalTitle, String status, LocalDate dueDate,
            BigDecimal progressPercent, int taskCount, Long goalId, Long dreamId, String dreamTitle) {
    }

    /** V111 (FR-111-21): the estimated hours of the week, how many open items have none, and the person's hours a week or null. */
    public record WeekHours(BigDecimal planned, int unestimated, BigDecimal perWeek) {
    }

    /** V111 (FR-111-22): an open task or step that was planned for the week before. */
    public record OpenItem(String kind, Long id, String title, String dreamTitle) {
    }

    /** D-68-2, BR-68-2: the percent is null, never 0, when nothing is planned. */
    public record TasksDone(int planned, int done, Integer percent) {
    }

    public record WeekPlanResponse(LocalDate weekStart, LocalDate weekEnd, LocalDate thisWeek, TasksDone tasksDone,
            List<WeekPlanTask> tasks, List<PlannedStep> steps, WeekHours hours, List<OpenItem> lastWeekOpen) {
        public WeekPlanResponse {
            tasks = Copies.list(tasks);
            steps = Copies.list(steps);
            lastWeekOpen = Copies.list(lastWeekOpen);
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
