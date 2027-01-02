package com.visionmapping.service.ai;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.request.PlanCapacityRequest;
import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanFillDatesRequest.Mode;
import com.visionmapping.dto.response.AiPlanResponses.PlanCapacity;
import com.visionmapping.dto.response.AiPlanResponses.WeekLoad;
import com.visionmapping.dto.response.PlanScheduleResponses.DateNotFixed;
import com.visionmapping.dto.response.PlanScheduleResponses.DateProposal;
import com.visionmapping.dto.response.PlanScheduleResponses.PlanLoad;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.ai.PlanDates.StepNode;
import com.visionmapping.service.ai.PlanWeekLoad.Work;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.WorkDays;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V76 Phase 3 (FR-76-32 to FR-76-38): dates and hours for Build my plan's When
 * step. It proposes dates for the stored draft and adds up the weeks, by rules
 * only: it never calls AI and never saves plan data (BR-76-04). Everything is
 * read as the caller's own, so another user's dream answers 404.
 */
@Service
@RequiredArgsConstructor
public class PlanScheduleService {

    static final String STILL_FULL = "Some weeks are still too full. Nothing more can move without going past its step or goal date.";
    static final String NO_LATER_DATE = "No later date makes every week fit. Try more hours a week, or less work.";
    static final String FIXED_DEADLINE = "Your dream's date is a fixed deadline, so it can't move.";
    static final String NO_DREAM_DATE = "Your dream has no target date from today on yet. Choose one first.";
    static final String NO_HOURS = "Say how many hours a week you have first.";

    private final EntityLookup lookup;
    private final PlanBuilderDraftService drafts;
    private final VisionStepRepository stepRepository;
    private final TaskItemRepository taskRepository;
    private final AppUserRepository userRepository;
    private final Clock personClock;

    @Transactional(readOnly = true)
    public DateProposal propose(Long dreamId, Mode mode) {
        AppUser user = lookup.currentUser();
        PlanDates plan = plan(dreamId, drafts.stored(dreamId));
        WorkDays workDays = WorkDays.of(user.getPlanWorkDays());
        if (mode == Mode.FILL || mode == Mode.FIX) {
            PlanDateFiller filler = new PlanDateFiller(plan, workDays);
            if (mode == Mode.FIX) {
                filler.fix();
            } else {
                filler.fill();
            }
            List<DateNotFixed> left = filler.notFixed();
            // Suggest dates only fills: a date it did not touch is Fix all's work.
            return new DateProposal(plan.changes(), mode == Mode.FIX ? left : undated(plan, left), plan.newDreamDate());
        }
        if (user.getPlanHoursPerWeek() == null) {
            throw new BusinessRuleException(NO_HOURS);
        }
        PlanWeekLoad load = new PlanWeekLoad(plan, savedWork(user, plan), workDays, user.getPlanHoursPerWeek());
        String left = mode == Mode.SPREAD ? spread(load) : moreTime(plan, load);
        return new DateProposal(plan.changes(), left == null ? List.of() : List.of(new DateNotFixed("PLAN", null, null, left)),
                plan.newDreamDate());
    }

    private static List<DateNotFixed> undated(PlanDates plan, List<DateNotFixed> left) {
        Set<String> keys = plan.newItems().stream().filter(item -> item.date == null).map(item -> String.valueOf(item.key))
                .collect(Collectors.toSet());
        return left.stream().filter(item -> keys.contains(String.valueOf(item.itemKey()))).toList();
    }

    @Nullable
    private static String spread(PlanWeekLoad load) {
        load.spread();
        return load.anyFull() ? STILL_FULL : null;
    }

    @Nullable
    private static String moreTime(PlanDates plan, PlanWeekLoad load) {
        if (plan.dreamFixed) {
            return FIXED_DEADLINE;
        }
        if (plan.dreamDate == null || !plan.dreamDate.isAfter(plan.today)) {
            return NO_DREAM_DATE;
        }
        return load.moreTime() ? null : NO_LATER_DATE;
    }

    /** FR-76-36, FR-76-37: hours a week for the stored draft and everything saved, and what is left out. */
    @Transactional(readOnly = true)
    public PlanLoad load(Long dreamId) {
        return load(dreamId, drafts.stored(dreamId));
    }

    /** V134 (6.5): the same hours a week for what is saved, without a draft. */
    @Transactional(readOnly = true)
    public PlanLoad loadOfSavedPlan(Long dreamId) {
        return load(dreamId, new PlanDraftContent(List.of(), List.of(), List.of(), List.of(), false, null, null, false, null));
    }

    PlanLoad load(Long dreamId, PlanDraftContent content) {
        AppUser user = lookup.currentUser();
        PlanDates plan = plan(dreamId, content);
        PlanWeekLoad load = new PlanWeekLoad(plan, savedWork(user, plan), WorkDays.of(user.getPlanWorkDays()), user.getPlanHoursPerWeek());
        return new PlanLoad(user.getPlanHoursPerWeek(), load.weeks(), load.later(), load.withoutHours(), load.withoutDate());
    }

    private PlanDates plan(Long dreamId, PlanDraftContent content) {
        Dream dream = lookup.dream(dreamId);
        return PlanDates.of(dream, content, lookup, LocalDate.now(personClock));
    }

    /**
     * The saved plan's open work, every dream's. A step with open tasks counts by its tasks, and so does a saved step
     * that gets tasks in this draft.
     */
    private List<Work> savedWork(AppUser user, @Nullable PlanDates plan) {
        LocalDate today = LocalDate.now(personClock);
        List<TaskItem> tasks = inView(taskRepository.findByUser_IdAndArchivedFalse(user.getId())).stream()
                .filter(task -> task.getStatus() != WorkStatus.COMPLETED).toList();
        Set<Long> stepsWithTasks = tasks.stream().map(task -> task.getStep().getId()).collect(Collectors.toCollection(HashSet::new));
        if (plan != null) {
            plan.steps().filter(step -> !step.tasks.isEmpty()).map(StepNode::savedId).flatMap(Optional::stream).forEach(stepsWithTasks::add);
        }
        List<Work> work = new ArrayList<>();
        for (TaskItem task : tasks) {
            if (task.getDueDate() != null && task.getEstimatedHours() != null) {
                LocalDate start = task.getStartDate() != null ? task.getStartDate() : opens(task.getStep(), today);
                work.add(new Work(start, task.getDueDate(), task.getEstimatedHours().doubleValue()));
            }
        }
        for (VisionStep step : inView(stepRepository.findByUser_IdAndArchivedFalse(user.getId()))) {
            if (step.getStatus() != WorkStatus.COMPLETED && !stepsWithTasks.contains(step.getId()) && step.getTargetDate() != null
                    && step.getEstimatedHours() != null) {
                work.add(new Work(opens(step, today), step.getTargetDate(), step.getEstimatedHours().doubleValue()));
            }
        }
        return work;
    }

    /** D-76-6: the start date, or the later of today and the date of the step it waits for. */
    private static LocalDate opens(VisionStep step, LocalDate today) {
        if (step.getStartDate() != null) {
            return step.getStartDate();
        }
        LocalDate waited = Stream.ofNullable(step.getStartsAfter()).map(VisionStep::getTargetDate).filter(date -> date != null).findFirst()
                .orElse(today);
        return waited.isAfter(today) ? waited : today;
    }

    /** PB-FR-16, FR-76-34: the user's hours a week, the days they work, and the hours the saved plan asks of each week. */
    @Transactional(readOnly = true)
    public PlanCapacity capacity() {
        AppUser user = lookup.currentUser();
        LocalDate monday = LocalDate.now(personClock).with(DayOfWeek.MONDAY);
        WorkDays workDays = WorkDays.of(user.getPlanWorkDays());
        double[] weeks = new double[PlanWeekLoad.WEEKS_SHOWN];
        savedWork(user, null).forEach(work -> PlanWeekLoad.add(weeks, monday, work, workDays));
        List<WeekLoad> planned = IntStream.range(0, weeks.length).filter(index -> weeks[index] > 0)
                .mapToObj(index -> new WeekLoad(monday.plusWeeks(index), PlanWeekLoad.rounded(weeks[index]))).toList();
        return new PlanCapacity(user.getPlanHoursPerWeek(), planned, workDays.codes());
    }

    /** Remembers the hours a week, and the working days when they are sent. */
    @Transactional
    public PlanCapacity saveCapacity(PlanCapacityRequest request) {
        AppUser user = userRepository.findById(lookup.userId()).orElseThrow();
        user.setPlanHoursPerWeek(request.hoursPerWeek());
        if (request.workDays() != null) {
            user.setPlanWorkDays(String.join(",", WorkDays.of(String.join(",", request.workDays())).codes()));
        }
        return capacity();
    }
}
