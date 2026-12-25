package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.request.GrowthRequests.PlannedWeekRequest;
import com.visionmapping.dto.response.WeekPlanResponses.PlannedStep;
import com.visionmapping.dto.response.WeekPlanResponses.TasksDone;
import com.visionmapping.dto.response.WeekPlanResponses.WeekPlanResponse;
import com.visionmapping.dto.response.WeekPlanResponses.WeekPlanTask;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V68 (GM-FR-02, GM-FR-03, D-68-1, D-68-2): tasks planned into a week and the
 * week's Tasks done %. A task is planned for a week when its planned week is
 * that week, or, with no planned week, its due date falls in it. Archived
 * tasks are left out (BR-68-5).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class TaskWeekPlanService {

    static final String PLANNED = "PLANNED";
    static final String DUE = "DUE";

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final TaskItemRepository taskItemRepository;
    private final VisionStepRepository visionStepRepository;

    /** GM-FR-03: the week starting on the Monday on or before weekStart; this week when left out. */
    @Transactional(readOnly = true)
    public WeekPlanResponse weekPlan(@Nullable LocalDate weekStart) {
        AppUser user = lookup.currentUser();
        LocalDate thisWeek = GrowthClock.weekStart(growthClock.today(user));
        LocalDate week = weekStart == null ? thisWeek : GrowthClock.weekStart(weekStart);
        List<TaskItem> planned = plannedFor(taskItemRepository.findByUser_IdAndArchivedFalse(user.getId()), week);
        List<WeekPlanTask> tasks = inView(planned).stream()
                .map(task -> row(task, week))
                .sorted(Comparator.comparing((WeekPlanTask row) -> text(row.dreamTitle()))
                        .thenComparing(row -> text(row.goalTitle()))
                        .thenComparing(WeekPlanTask::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(WeekPlanTask::id))
                .toList();
        List<PlannedStep> steps = inView(visionStepRepository.findByUser_IdAndArchivedFalseAndPlannedWeek(user.getId(), week)).stream()
                .sorted(Comparator.comparing(VisionStep::getId))
                .map(step -> new PlannedStep(step.getId(), step.getCode(), step.getTitle(),
                        step.getGoal() == null ? null : step.getGoal().getTitle(), step.getStatus().name()))
                .toList();
        return new WeekPlanResponse(week, week.plusDays(6), thisWeek, tasksDone(planned), tasks, steps);
    }

    /** GM-FR-02, BR-68-1: plans (or, with a blank week, unplans) each task; any day is stored as its Monday. */
    public void plan(PlannedWeekRequest request) {
        LocalDate week = request.plannedWeek().isBlank() ? null : GrowthClock.weekStart(LocalDate.parse(request.plannedWeek()));
        for (Long id : request.taskIds()) {
            lookup.task(id).setPlannedWeek(week);
        }
    }

    /** D-68-1: the tasks planned for the week, archived ones left out. */
    public static List<TaskItem> plannedFor(List<TaskItem> tasks, LocalDate week) {
        return tasks.stream().filter(task -> !task.isArchived() && isPlannedFor(task, week)).toList();
    }

    public static boolean isPlannedFor(TaskItem task, LocalDate week) {
        if (task.getPlannedWeek() != null) {
            return task.getPlannedWeek().equals(week);
        }
        LocalDate due = task.getDueDate();
        return due != null && !due.isBefore(week) && !due.isAfter(week.plusDays(6));
    }

    /** D-68-2, BR-68-2, BR-68-5: done over planned; no percent when nothing is planned. */
    public static TasksDone tasksDone(List<TaskItem> planned) {
        int done = (int) planned.stream().filter(task -> task.getStatus() == WorkStatus.COMPLETED).count();
        return new TasksDone(planned.size(), done, planned.isEmpty() ? null : Math.round(done * 100f / planned.size()));
    }

    private static WeekPlanTask row(TaskItem task, LocalDate week) {
        VisionStep step = task.getStep();
        Goal goal = step == null ? null : step.getGoal();
        Dream dream = goal == null ? null : goal.getDream();
        return new WeekPlanTask(task.getId(), task.getCode(), task.getTitle(), task.getDueDate(), task.getStatus(),
                week.equals(task.getPlannedWeek()) ? PLANNED : DUE,
                step == null ? null : step.getId(), step == null ? null : step.getTitle(),
                goal == null ? null : goal.getId(), goal == null ? null : goal.getTitle(),
                dream == null ? null : dream.getId(), dream == null ? null : dream.getTitle());
    }

    private static String text(@Nullable String value) {
        return value == null ? "" : value.toLowerCase();
    }
}
