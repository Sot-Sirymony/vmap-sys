package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.request.GrowthRequests.PlannedWeekRequest;
import com.visionmapping.dto.response.WeekPlanResponses.OpenItem;
import com.visionmapping.dto.response.WeekPlanResponses.PlannedStep;
import com.visionmapping.dto.response.WeekPlanResponses.TasksDone;
import com.visionmapping.dto.response.WeekPlanResponses.WeekHours;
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
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;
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
        List<TaskItem> all = taskItemRepository.findByUser_IdAndArchivedFalse(user.getId());
        List<TaskItem> visible = inView(all);
        List<TaskItem> planned = plannedFor(all, week);
        Map<Long, List<TaskItem>> byStep = visible.stream().filter(task -> task.getStep() != null)
                .collect(Collectors.groupingBy(task -> task.getStep().getId()));
        LocalDate before = week.minusWeeks(1);
        List<VisionStep> bothWeeks = inView(visionStepRepository.findByUser_IdAndArchivedFalseAndPlannedWeekIn(user.getId(), List.of(before, week)));
        List<VisionStep> plannedSteps = stepsOf(bothWeeks, week);
        List<WeekPlanTask> tasks = inView(planned).stream()
                .map(task -> row(task, week))
                .sorted(Comparator.comparing((WeekPlanTask row) -> text(row.dreamTitle()))
                        .thenComparing(row -> text(row.goalTitle()))
                        .thenComparing(WeekPlanTask::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(WeekPlanTask::id))
                .toList();
        List<PlannedStep> steps = plannedSteps.stream()
                .map(step -> row(step, byStep.getOrDefault(step.getId(), List.of()).size()))
                .toList();
        return new WeekPlanResponse(week, week.plusDays(6), thisWeek, tasksDone(planned), tasks, steps,
                hours(user, week, inView(planned), plannedSteps, byStep),
                week.equals(thisWeek) ? openFrom(before, visible, stepsOf(bothWeeks, before)) : List.of());
    }

    private static List<VisionStep> stepsOf(List<VisionStep> steps, LocalDate week) {
        return steps.stream()
                .filter(step -> week.equals(step.getPlannedWeek()))
                .sorted(Comparator.comparing(VisionStep::getId))
                .toList();
    }

    /**
     * V111 (FR-111-21): the hours the week asks for. As in Build my plan, a step with tasks counts by its open tasks,
     * each once, and not those the person planned for another week.
     */
    private static WeekHours hours(AppUser user, LocalDate week, List<TaskItem> planned, List<VisionStep> steps, Map<Long, List<TaskItem>> byStep) {
        Map<Long, TaskItem> tasks = new LinkedHashMap<>();
        planned.stream().filter(task -> task.getStatus() != WorkStatus.PAUSED).forEach(task -> tasks.put(task.getId(), task));
        List<VisionStep> alone = new ArrayList<>();
        for (VisionStep step : steps) {
            List<TaskItem> own = byStep.getOrDefault(step.getId(), List.of());
            own.stream().filter(task -> isOpen(task.getStatus()))
                    .filter(task -> task.getPlannedWeek() == null || task.getPlannedWeek().equals(week))
                    .forEach(task -> tasks.put(task.getId(), task));
            if (own.isEmpty() && step.getStatus() != WorkStatus.PAUSED) {
                alone.add(step);
            }
        }
        BigDecimal sum = Stream.concat(tasks.values().stream().map(TaskItem::getEstimatedHours), alone.stream().map(VisionStep::getEstimatedHours))
                .filter(TaskWeekPlanService::isEstimate).reduce(BigDecimal.ZERO, BigDecimal::add);
        long missing = tasks.values().stream().filter(task -> isOpen(task.getStatus()) && !isEstimate(task.getEstimatedHours())).count()
                + alone.stream().filter(step -> isOpen(step.getStatus()) && !isEstimate(step.getEstimatedHours())).count();
        BigDecimal perWeek = user.getPlanHoursPerWeek();
        return new WeekHours(sum.setScale(1, RoundingMode.HALF_UP), (int) missing, isEstimate(perWeek) ? perWeek : null);
    }

    private static boolean isEstimate(@Nullable BigDecimal hours) {
        return hours != null && hours.signum() > 0;
    }

    private static boolean isOpen(WorkStatus status) {
        return status != WorkStatus.COMPLETED && status != WorkStatus.PAUSED;
    }

    /** V111 (FR-111-22, BR-111-5): what was planned for the week and is still open. It is only named, never moved. */
    private static List<OpenItem> openFrom(LocalDate week, List<TaskItem> visible, List<VisionStep> planned) {
        Stream<OpenItem> tasks = visible.stream()
                .filter(task -> week.equals(task.getPlannedWeek()) && isOpen(task.getStatus()))
                .sorted(Comparator.comparing(TaskItem::getId))
                .map(task -> new OpenItem("TASK", task.getId(), task.getTitle(), dreamTitle(task.getStep())));
        Stream<OpenItem> steps = planned.stream()
                .filter(step -> isOpen(step.getStatus()))
                .map(step -> new OpenItem("STEP", step.getId(), step.getTitle(), dreamTitle(step)));
        return Stream.concat(tasks, steps).toList();
    }

    @Nullable
    private static String dreamTitle(@Nullable VisionStep step) {
        Goal goal = step == null ? null : step.getGoal();
        return goal == null || goal.getDream() == null ? null : goal.getDream().getTitle();
    }

    private static PlannedStep row(VisionStep step, int taskCount) {
        Goal goal = step.getGoal();
        Dream dream = goal == null ? null : goal.getDream();
        return new PlannedStep(step.getId(), step.getCode(), step.getTitle(), goal == null ? null : goal.getTitle(), step.getStatus().name(),
                step.getTargetDate(), step.getProgressPercent(), taskCount, goal == null ? null : goal.getId(),
                dream == null ? null : dream.getId(), dream == null ? null : dream.getTitle());
    }

    /** GM-FR-02, BR-68-1, V111 FR-111-18: plans (or, with a blank week, unplans) each task and step; any day is stored as its Monday. */
    public void plan(PlannedWeekRequest request) {
        LocalDate week = request.plannedWeek().isBlank() ? null : GrowthClock.weekStart(LocalDate.parse(request.plannedWeek()));
        for (Long id : request.tasks()) {
            lookup.task(id).setPlannedWeek(week);
        }
        for (Long id : request.steps()) {
            lookup.step(id).setPlannedWeek(week);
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
