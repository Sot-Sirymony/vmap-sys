package com.visionmapping.service.change;

import static com.visionmapping.service.support.ServiceSupport.isBlank;

import com.visionmapping.dto.request.RecordChangeRequests;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.RecordField;
import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ProgressOverride;
import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Comparator;
import java.util.Objects;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V103 (FR-103-02, table 6.5): changes one field of one record, checking only
 * the rules that concern that field. Status changes go through the services, so
 * their rules stay in one place. Runs inside the caller's transaction.
 */
@Component
@RequiredArgsConstructor
class RecordChanger {

    private final EntityLookup lookup;
    private final TaskItemService taskItemService;
    private final VisionStepService visionStepService;
    private final GoalService goalService;
    private final DreamService dreamService;
    private final ObstacleService obstacleService;
    private final PartnerService partnerService;
    private final TaskItemRepository taskItemRepository;
    private final VisionStepRepository visionStepRepository;
    private final GoalRepository goalRepository;
    private final Clock personClock;

    void change(RecordChangeRequests.FieldChange change, Object record, RecordChangeRequests.RecordChangeBatch request) {
        if (Boolean.parseBoolean(RecordStates.of(record).get("archived"))) {
            throw new ChangeRefused("ARCHIVED", "Archived records cannot be changed.");
        }
        requireUnchanged(change, record);
        if (sameValue(change.field(), change.to(), RecordStates.of(record).get(key(change.field())))) {
            return;
        }
        requireFieldOf(change.kind(), change.field());
        switch (change.field()) {
            case STATUS -> status(change, record, request);
            case PRIORITY -> priority(record, value(Priority.class, change.to()));
            case SEVERITY -> ((Obstacle) record).setSeverity(value(Severity.class, change.to()));
            case DATE -> date(record, date(change.to()));
        }
    }

    private static String key(RecordField field) {
        return switch (field) {
            case STATUS -> "status";
            case PRIORITY -> "priority";
            case SEVERITY -> "severity";
            case DATE -> "date";
        };
    }

    private static void requireFieldOf(RecordKind kind, RecordField field) {
        boolean has = switch (field) {
            case STATUS -> true;
            case PRIORITY, DATE -> kind != RecordKind.OBSTACLE && kind != RecordKind.PARTNER;
            case SEVERITY -> kind == RecordKind.OBSTACLE;
        };
        if (!has) {
            throw new BusinessRuleException("This record has no such field.");
        }
    }

    /** FR-103-03: never overwrite a value the person has not seen. */
    private static void requireUnchanged(RecordChangeRequests.FieldChange change, Object record) {
        String now = RecordStates.of(record).get(key(change.field()));
        if (!sameValue(change.field(), change.from(), now)) {
            throw new ChangeRefused("CHANGED_ELSEWHERE", "This record was changed elsewhere.", now, null);
        }
    }

    private static boolean sameValue(RecordField field, @Nullable String sent, @Nullable String stored) {
        if (field == RecordField.DATE) {
            return Objects.equals(date(sent), date(stored));
        }
        return Objects.equals(sent, stored);
    }

    private void status(RecordChangeRequests.FieldChange change, Object record, RecordChangeRequests.RecordChangeBatch request) {
        switch (change.kind()) {
            case TASK -> taskStatus((TaskItem) record, value(WorkStatus.class, change.to()), request);
            case STEP -> stepStatus((VisionStep) record, value(WorkStatus.class, change.to()));
            case GOAL -> goalStatus((Goal) record, value(WorkStatus.class, change.to()), request.confirmed());
            case DREAM -> dreamStatus((Dream) record, value(DreamStatus.class, change.to()));
            case OBSTACLE -> obstacleStatus((Obstacle) record, value(ObstacleStatus.class, change.to()), request.rootCause());
            case PARTNER -> partnerStatus((Partner) record, value(PartnerStatus.class, change.to()));
        }
    }

    private void taskStatus(TaskItem task, WorkStatus next, RecordChangeRequests.RecordChangeBatch request) {
        String reason = request.blockerReason();
        // A reason typed for this one task replaces the one it has; asked once for several, it fills the empty ones only.
        boolean typedForIt = request.changes().size() == 1 && !isBlank(reason);
        if (next == WorkStatus.BLOCKED && (isBlank(task.getBlockerReason()) || typedForIt)) {
            if (reason == null || reason.isBlank()) {
                throw new ChangeRefused("NEEDS_REASON", "Blocked tasks must include a blocker reason.");
            }
            taskItemService.blockTask(task.getId(), reason);
            return;
        }
        taskItemService.updateTaskStatus(task.getId(), next, request.changeNote());
    }

    private void stepStatus(VisionStep step, WorkStatus next) {
        if (next == WorkStatus.COMPLETED && step.isComplex()
                && taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(step.getId(), lookup.userId()).isEmpty()) {
            throw new ChangeRefused("NEEDS_TASK", "A complex step must have at least one task before it can be completed.");
        }
        visionStepService.updateStepStatus(step.getId(), next, ProgressOverride.NONE);
    }

    /** R-5: open steps are asked about, however the goal is completed. */
    private void goalStatus(Goal goal, WorkStatus next, boolean confirmed) {
        if (next == WorkStatus.COMPLETED && !confirmed) {
            long open = visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), lookup.userId()).stream()
                    .filter(step -> step.getStatus() != WorkStatus.COMPLETED)
                    .count();
            if (open > 0) {
                throw new ChangeRefused("OPEN_STEPS", "This goal still has steps that are not completed.", Long.toString(open), null);
            }
        }
        goalService.updateGoalStatus(goal.getId(), next, ProgressOverride.MANUAL);
    }

    private void dreamStatus(Dream dream, DreamStatus next) {
        if (next == DreamStatus.ARCHIVED) {
            throw new BusinessRuleException("Use Archive to archive a dream.");
        }
        if (dream.getStatus() == DreamStatus.IDEA && next != DreamStatus.IDEA && isBlank(dream.getWhyImportant())) {
            throw new ChangeRefused("NEEDS_WHY", "Please write why this dream matters to you first.");
        }
        try {
            dreamService.updateDreamStatus(dream.getId(), next);
        } catch (BusinessRuleException rule) {
            throw new ChangeRefused("NEEDS_DECISION_CHECK", rule.getMessage());
        }
    }

    private void obstacleStatus(Obstacle obstacle, ObstacleStatus next, @Nullable String rootCause) {
        if (next == ObstacleStatus.RESOLVED && isBlank(obstacle.getRootCause())) {
            if (obstacle.getObstacleType() == ObstacleType.PARTNER) {
                throw new ChangeRefused("NEEDS_FORM", "Open the obstacle to answer its questions first.");
            }
            if (rootCause == null || rootCause.isBlank()) {
                throw new ChangeRefused("NEEDS_ROOT_CAUSE", "Resolved obstacles must include a root cause.");
            }
            obstacle.setRootCause(rootCause.strip());
        }
        try {
            obstacleService.updateObstacleStatus(obstacle.getId(), next);
        } catch (BusinessRuleException rule) {
            throw new ChangeRefused("NEEDS_FORM", rule.getMessage());
        }
    }

    private void partnerStatus(Partner partner, PartnerStatus next) {
        boolean unchecked = next == PartnerStatus.ACTIVE && partner.getVettedAt() == null
                && (partner.getSupportType() == PartnerSupportType.FINANCIAL
                        || partner.getSupportType() == PartnerSupportType.TECHNICAL);
        if (unchecked) {
            throw new ChangeRefused("NEEDS_FORM", "Open the person to check them before you set them to Active.");
        }
        partnerService.updatePartnerStatus(partner.getId(), next);
    }

    private void priority(Object record, Priority next) {
        if (record instanceof TaskItem task) {
            task.setPriority(next);
        } else if (record instanceof VisionStep step) {
            step.setPriority(next);
        } else if (record instanceof Goal goal) {
            goal.setPriority(next);
        } else if (record instanceof Dream dream) {
            dream.setPriority(next);
            try {
                dreamService.validateDecisionGate(dream);
            } catch (BusinessRuleException rule) {
                throw new ChangeRefused("NEEDS_DECISION_CHECK", rule.getMessage());
            }
        }
    }

    private void date(Object record, @Nullable LocalDate next) {
        if (record instanceof TaskItem task) {
            if (next == null) {
                throw new ChangeRefused("DATE_REQUIRED", "A task needs a due date.");
            }
            task.setDueDate(next);
        } else if (record instanceof VisionStep step) {
            stepDate(step, next);
        } else if (record instanceof Goal goal) {
            requireNotBeforeStart(goal.getStartDate(), next);
            if (goal.getScheduleMode() == ScheduleMode.BOTTOM_UP) {
                requireNotBeforeChild(next, visionStepRepository
                        .findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), lookup.userId()).stream()
                        .map(VisionStep::getTargetDate), "This date is before one of its steps' dates.");
            }
            goal.setTargetDate(next);
        } else if (record instanceof Dream dream) {
            requireNotBeforeStart(dream.getStartDate(), next);
            if (dream.getScheduleMode() == ScheduleMode.BOTTOM_UP) {
                requireNotBeforeChild(next, goalRepository
                        .findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), lookup.userId()).stream()
                        .map(Goal::getTargetDate), "This date is before one of its goals' dates.");
            }
            dream.setTargetDate(next);
        }
    }

    private void stepDate(VisionStep step, @Nullable LocalDate next) {
        requireNotBeforeStart(step.getStartDate(), next);
        requireNotBeforeChild(next, taskItemRepository
                .findByStep_IdAndUser_IdAndArchivedFalse(step.getId(), lookup.userId()).stream()
                .map(TaskItem::getDueDate), "This date is before one of its tasks' due dates.");
        // AI-FR-11: moving an overdue, unfinished step to a new date counts as a slip, as a full save does.
        LocalDate before = step.getTargetDate();
        if (before != null && next != null && before.isBefore(LocalDate.now(personClock)) && step.getStatus() != WorkStatus.COMPLETED) {
            step.setOverdueReschedules(step.getOverdueReschedules() + 1);
        }
        step.setTargetDate(next);
    }

    private static void requireNotBeforeStart(@Nullable LocalDate start, @Nullable LocalDate next) {
        if (start != null && next != null && next.isBefore(start)) {
            throw new ChangeRefused("DATE_BEFORE_START", "This date is before the start date.", null, start.toString());
        }
    }

    private static void requireNotBeforeChild(@Nullable LocalDate next, Stream<@Nullable LocalDate> children, String message) {
        if (next == null) {
            return;
        }
        LocalDate latest = children.filter(Objects::nonNull).max(Comparator.naturalOrder()).orElse(null);
        if (latest != null && next.isBefore(latest)) {
            throw new ChangeRefused("DATE_BEFORE_CHILD", message, null, latest.toString());
        }
    }

    private static <E extends Enum<E>> E value(Class<E> type, @Nullable String name) {
        for (E constant : type.getEnumConstants()) {
            if (constant.name().equals(name)) {
                return constant;
            }
        }
        throw new BusinessRuleException("That is not a value this field can have.");
    }

    @Nullable
    private static LocalDate date(@Nullable String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(text);
        } catch (DateTimeParseException invalid) {
            throw new BusinessRuleException("That is not a real date.");
        }
    }
}
