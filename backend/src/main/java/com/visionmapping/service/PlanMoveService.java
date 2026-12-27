package com.visionmapping.service;

import com.visionmapping.dto.request.PlanMoveRequests;
import com.visionmapping.dto.response.PlanMoveResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.change.RecordState;
import com.visionmapping.service.change.UndoEntries;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ObstacleAnchorSync;
import com.visionmapping.service.support.ProgressCalculator;
import com.visionmapping.service.support.SiblingPlaces;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V115 (FR-115-04 to FR-115-07, NFR-115-01): moves one goal, step or task to another parent, and undoes it, in one
 * transaction. A move finishes nothing (BR-115-1), so it never completes a parent; unfinished work that arrives
 * under a Completed one opens it again, as everywhere (Rule 11). The Undo is signed and kept by the browser, as for
 * changed fields (V103).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class PlanMoveService {

    private static final String PARENT = "parentId";
    private static final String PLACE = "place";
    private static final String STARTS_AFTER = "startsAfter";
    /** The steps that started after the moved one, separated by commas. */
    private static final String FOLLOWERS = "followers";
    private static final String STATUS = "status";
    private static final String COMPLETED_AT = "completedAt";
    private static final String PROGRESS = "progress";

    private final EntityLookup lookup;
    private final ProgressCalculator progress;
    private final ObstacleAnchorSync obstacleAnchorSync;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final UndoEntries undoEntries;
    private final EntityManager entityManager;

    public PlanMoveResponse move(PlanMoveRequests.PlanMove request) {
        RecordKind parentKind = parentKind(request.kind());
        Object item = find(request.kind(), request.itemId());
        Object oldParent = parentOf(item);
        Object newParent = find(parentKind, request.parentId());
        lockAndRead(item, oldParent, newParent);
        if (archived(item)) {
            throw new BusinessRuleException("Restore it before moving it.");
        }
        if (archived(newParent)) {
            throw new BusinessRuleException("\"" + titleOf(newParent) + "\" is archived. Choose another place, or restore it first.");
        }
        if (idOf(oldParent).equals(idOf(newParent))) {
            throw new BusinessRuleException("It is already under \"" + titleOf(newParent) + "\".");
        }

        List<Tracked> above = track(oldParent, newParent);
        Map<String, String> before = new LinkedHashMap<>();
        before.put(PARENT, idOf(oldParent).toString());
        before.put(PLACE, text(placeOf(item)));
        List<PlanMoveResponse.RemovedLink> removed = item instanceof VisionStep step ? cutLinks(step, before) : List.of();

        placeUnder(item, newParent, endOf(newParent));
        syncObstacles(item);
        entityManager.flush();
        workOut(oldParent, newParent, isOpen(item));
        entityManager.flush();

        List<RecordState> states = new ArrayList<>();
        states.add(new RecordState(request.kind(), request.itemId(), false, before, Map.of(PARENT, idOf(newParent).toString())));
        above.forEach(one -> states.add(one.state()));
        String undo = undoEntries.write(new UndoEntries.Entry(lookup.userId(), states));
        return answer(request.kind(), item, newParent, removed, above, undo);
    }

    /** FR-115-07: only the parent, the place and the removed links change back, with what the move did to the parents. */
    public PlanMoveResponse undo(PlanMoveRequests.PlanMoveUndo request) {
        UndoEntries.Entry entry = undoEntries.read(request.undo(), lookup.userId());
        RecordState moved = entry.states().get(0);
        String cameFrom = moved.before().get(PARENT);
        if (cameFrom == null) {
            throw new BusinessRuleException("This change can no longer be undone.");
        }
        Object item = find(moved.kind(), moved.id());
        Object now = parentOf(item);
        if (archived(item) || !idOf(now).toString().equals(moved.after().get(PARENT))) {
            throw new BusinessRuleException("It was moved or archived since, so nothing was changed.");
        }
        Object old = oldParent(parentKind(moved.kind()), Long.valueOf(cameFrom));
        lockAndRead(item, now, old);
        List<Tracked> above = track(now, old);
        // What a person set on a parent since the move stays.
        List<RecordState> untouched = entry.states().stream().skip(1)
                .filter(state -> statusOf(find(state.kind(), state.id())).equals(state.after().get(STATUS))).toList();

        String place = moved.before().get(PLACE);
        placeUnder(item, old, place == null ? null : Integer.valueOf(place));
        if (item instanceof VisionStep step) {
            restoreLinks(step, moved.before());
        }
        syncObstacles(item);
        entityManager.flush();
        workOut(now, old, isOpen(item));
        entityManager.flush();
        // Steps before goals: a goal's progress is worked out from them.
        untouched.stream().filter(state -> state.kind() == RecordKind.STEP).forEach(this::putParentBack);
        entityManager.flush();
        for (Goal goal : goalsOf(now, old)) {
            progress.refreshAfterArchiveChange(List.of(), List.of(goal));
        }
        untouched.stream().filter(state -> state.kind() == RecordKind.GOAL).forEach(this::putParentBack);
        entityManager.flush();
        return answer(moved.kind(), item, old, List.of(), above, null);
    }

    private Object oldParent(RecordKind kind, Long id) {
        Object old;
        try {
            old = find(kind, id);
        } catch (ResourceNotFoundException gone) {
            throw new BusinessRuleException("The place it came from was deleted, so nothing was changed.");
        }
        if (archived(old)) {
            throw new BusinessRuleException("\"" + titleOf(old) + "\" was archived, so nothing was changed. Restore it first.");
        }
        return old;
    }

    // ------------------------------------------------------------------ "starts after"

    /** A step only starts after a step of its own goal, so both directions of the link end with a move. */
    private List<PlanMoveResponse.RemovedLink> cutLinks(VisionStep step, Map<String, String> before) {
        List<PlanMoveResponse.RemovedLink> removed = new ArrayList<>();
        VisionStep earlier = step.getStartsAfter();
        before.put(STARTS_AFTER, earlier == null ? null : earlier.getId().toString());
        if (earlier != null) {
            removed.add(new PlanMoveResponse.RemovedLink(step.getId(), step.getTitle(), earlier.getId(), earlier.getTitle()));
            step.setStartsAfter(null);
        }
        List<String> followers = new ArrayList<>();
        for (VisionStep follower : visionStepRepository.findByStartsAfter_IdAndUser_Id(step.getId(), step.getUser().getId())) {
            followers.add(follower.getId().toString());
            follower.setStartsAfter(null);
            if (!follower.isArchived()) {
                removed.add(new PlanMoveResponse.RemovedLink(follower.getId(), follower.getTitle(), step.getId(), step.getTitle()));
            }
        }
        before.put(FOLLOWERS, String.join(",", followers));
        return removed;
    }

    /** A link comes back only where both steps still stand under the old goal and no newer link was made. */
    private void restoreLinks(VisionStep step, Map<String, String> before) {
        Long goalId = step.getGoal().getId();
        String earlierId = before.get(STARTS_AFTER);
        if (earlierId != null) {
            stepUnder(Long.valueOf(earlierId), goalId).ifPresent(step::setStartsAfter);
        }
        Stream.of(Objects.requireNonNullElse(before.get(FOLLOWERS), "").split(",")).filter(id -> !id.isEmpty())
                .flatMap(id -> stepUnder(Long.valueOf(id), goalId).stream())
                .filter(follower -> follower.getStartsAfter() == null)
                .forEach(follower -> follower.setStartsAfter(step));
    }

    private java.util.Optional<VisionStep> stepUnder(Long id, Long goalId) {
        return visionStepRepository.findByIdAndUser_Id(id, lookup.userId()).filter(step -> step.getGoal().getId().equals(goalId));
    }

    // ------------------------------------------------------------------ progress and status of the parents

    private void workOut(Object from, Object to, boolean open) {
        List<VisionStep> steps = Stream.of(from, to).filter(VisionStep.class::isInstance).map(VisionStep.class::cast).toList();
        progress.refreshAfterArchiveChange(steps, goalsOf(from, to));
        if (!open) {
            return;
        }
        if (to instanceof VisionStep step) {
            progress.recalculateStepAfterOpening(step, 1);
        } else if (to instanceof Goal goal) {
            progress.recalculateGoalAfterOpening(goal, 1);
        }
    }

    /** The status a parent had, and the progress of one that is empty again. */
    private void putParentBack(RecordState state) {
        Object parent = find(state.kind(), state.id());
        Map<String, String> old = state.before();
        WorkStatus status = WorkStatus.valueOf(old.get(STATUS));
        BigDecimal typed = new BigDecimal(old.get(PROGRESS)).setScale(2, RoundingMode.HALF_UP);
        if (parent instanceof VisionStep step) {
            step.putBackStatus(status, instant(old.get(COMPLETED_AT)));
            if (taskItemRepository.countByStep_IdAndUser_IdAndArchivedFalse(step.getId(), lookup.userId()) == 0) {
                step.typeProgress(typed, false);
            }
        } else if (parent instanceof Goal goal) {
            goal.changeStatus(status);
            if (visionStepRepository.countByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), lookup.userId()) == 0) {
                goal.typeProgress(typed, false);
            }
        }
    }

    /** The parents, and for a task the goals above them, each once. */
    private List<Tracked> track(Object from, Object to) {
        List<Object> all = new ArrayList<>(List.of(from, to));
        if (from instanceof VisionStep) {
            all.addAll(goalsOf(from, to));
        }
        return all.stream().map(parent -> new Tracked(parent, statusOf(parent), completedAt(parent), progressOf(parent))).toList();
    }

    /** The goals a move rolls up into, each once; none for a goal that moves between dreams. */
    private static List<Goal> goalsOf(Object from, Object to) {
        return Stream.of(from, to)
                .map(parent -> parent instanceof VisionStep step ? step.getGoal() : parent)
                .filter(Goal.class::isInstance).map(Goal.class::cast).distinct().toList();
    }

    /** Two moves at the same moment must leave the right progress: lowest id first, so they never wait for each other. */
    private void lockAndRead(Object item, Object from, Object to) {
        goalsOf(from, to).stream().sorted(Comparator.comparing(Goal::getId))
                .forEach(goal -> entityManager.refresh(goal, LockModeType.PESSIMISTIC_WRITE));
        Stream.of(from, to, item).filter(record -> !(record instanceof Goal)).distinct().forEach(entityManager::refresh);
        if (!idOf(parentOf(item)).equals(idOf(from))) {
            throw new BusinessRuleException("It was moved at the same moment. Try again.");
        }
    }

    // ------------------------------------------------------------------ the answer

    private PlanMoveResponse answer(RecordKind kind, Object item, Object parent, List<PlanMoveResponse.RemovedLink> removed,
                                    List<Tracked> above, @Nullable String undo) {
        List<Long> siblings = siblingIds(parent);
        LocalDate date = dateOf(item);
        LocalDate parentDate = dateOf(parent);
        PlanMoveResponse.LaterThanParent later = date != null && parentDate != null && date.isAfter(parentDate)
                ? new PlanMoveResponse.LaterThanParent(date, parentDate) : null;
        return new PlanMoveResponse(kind, idOf(item), idOf(parent), titleOf(parent), siblings.indexOf(idOf(item)) + 1,
                siblings.size(), removed, later, above.stream().map(this::shown).toList(), undo);
    }

    private PlanMoveResponse.MovedParent shown(Tracked one) {
        Object parent = one.parent();
        boolean reopened = WorkStatus.COMPLETED.name().equals(one.status()) && !one.status().equals(statusOf(parent));
        return new PlanMoveResponse.MovedParent(kindOf(parent), idOf(parent), titleOf(parent), one.progress(), progressOf(parent), reopened);
    }

    private List<Long> siblingIds(Object parent) {
        Long userId = lookup.userId();
        if (parent instanceof VisionStep step) {
            return taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(step.getId(), userId).stream()
                    .sorted(Comparator.comparing(TaskItem::getSortOrder, Comparator.nullsLast(Comparator.naturalOrder()))
                            .thenComparing(TaskItem::getId)).map(TaskItem::getId).toList();
        }
        if (parent instanceof Goal goal) {
            return visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), userId).stream()
                    .sorted(Comparator.comparing(VisionStep::getSequenceNumber).thenComparing(VisionStep::getId))
                    .map(VisionStep::getId).toList();
        }
        return goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(idOf(parent), userId).stream()
                .sorted(GoalService.BY_ORDER).map(Goal::getId).toList();
    }

    // ------------------------------------------------------------------ one kind or the other

    private static RecordKind parentKind(RecordKind kind) {
        return switch (kind) {
            case TASK -> RecordKind.STEP;
            case STEP -> RecordKind.GOAL;
            case GOAL -> RecordKind.DREAM;
            default -> throw new BusinessRuleException("Only a goal, step or task can be moved.");
        };
    }

    private Object find(RecordKind kind, Long id) {
        return switch (kind) {
            case TASK -> lookup.task(id);
            case STEP -> lookup.step(id);
            case GOAL -> lookup.goal(id);
            default -> lookup.dream(id);
        };
    }

    private static Object parentOf(Object item) {
        if (item instanceof TaskItem task) {
            return task.getStep();
        }
        return item instanceof VisionStep step ? step.getGoal() : ((Goal) item).getDream();
    }

    private int endOf(Object parent) {
        if (parent instanceof VisionStep step) {
            return SiblingPlaces.endOfStep(taskItemRepository, step);
        }
        return parent instanceof Goal goal ? SiblingPlaces.endOfGoal(visionStepRepository, goal)
                : SiblingPlaces.endOfDream(goalRepository, (Dream) parent);
    }

    @Nullable
    private static Integer placeOf(Object item) {
        if (item instanceof TaskItem task) {
            return task.getSortOrder();
        }
        return item instanceof VisionStep step ? step.getSequenceNumber() : ((Goal) item).getSortOrder();
    }

    private static void placeUnder(Object item, Object parent, @Nullable Integer place) {
        if (item instanceof TaskItem task) {
            task.setStep((VisionStep) parent);
            task.setSortOrder(place);
        } else if (item instanceof VisionStep step) {
            step.setGoal((Goal) parent);
            step.setSequenceNumber(place);
        } else {
            ((Goal) item).setDream((Dream) parent);
            ((Goal) item).setSortOrder(place);
        }
    }

    private void syncObstacles(Object item) {
        if (item instanceof TaskItem task) {
            obstacleAnchorSync.afterTaskMoved(task);
        } else if (item instanceof VisionStep step) {
            obstacleAnchorSync.afterStepMoved(step);
        } else {
            obstacleAnchorSync.afterGoalMoved((Goal) item);
        }
    }

    private static boolean isOpen(Object item) {
        return !WorkStatus.COMPLETED.name().equals(statusOf(item));
    }

    private static RecordKind kindOf(Object record) {
        if (record instanceof VisionStep) {
            return RecordKind.STEP;
        }
        return record instanceof Goal ? RecordKind.GOAL : RecordKind.DREAM;
    }

    private static Long idOf(Object record) {
        if (record instanceof TaskItem task) {
            return task.getId();
        }
        if (record instanceof VisionStep step) {
            return step.getId();
        }
        return record instanceof Goal goal ? goal.getId() : ((Dream) record).getId();
    }

    private static String titleOf(Object record) {
        return ((com.visionmapping.entity.HideableEntity) record).visibleName();
    }

    private static boolean archived(Object record) {
        if (record instanceof TaskItem task) {
            return task.isArchived();
        }
        if (record instanceof VisionStep step) {
            return step.isArchived();
        }
        return record instanceof Goal goal ? goal.isArchived() : ((Dream) record).isArchived();
    }

    @Nullable
    private static LocalDate dateOf(Object record) {
        if (record instanceof TaskItem task) {
            return task.getDueDate();
        }
        if (record instanceof VisionStep step) {
            return step.getTargetDate();
        }
        return record instanceof Goal goal ? goal.getTargetDate() : ((Dream) record).getTargetDate();
    }

    private static String statusOf(Object record) {
        if (record instanceof TaskItem task) {
            return task.getStatus().name();
        }
        if (record instanceof VisionStep step) {
            return step.getStatus().name();
        }
        return record instanceof Goal goal ? goal.getStatus().name() : ((Dream) record).getStatus().name();
    }

    @Nullable
    private static String completedAt(Object record) {
        return record instanceof VisionStep step ? text(step.getCompletedAt()) : null;
    }

    /** A dream's progress is not stored while it has goals: it is the average of theirs (Rule 10). */
    private BigDecimal progressOf(Object parent) {
        if (parent instanceof VisionStep step) {
            return step.getProgressPercent();
        }
        if (parent instanceof Goal goal) {
            return goal.getProgressPercent();
        }
        Dream dream = (Dream) parent;
        List<Goal> goals = dream.isProgressCustom() ? List.of()
                : goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), lookup.userId());
        return goals.isEmpty() ? dream.getProgressPercent()
                : goals.stream().map(Goal::getProgressPercent).reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(goals.size()), 2, RoundingMode.HALF_UP);
    }

    @Nullable
    private static String text(@Nullable Object value) {
        return value == null ? null : value.toString();
    }

    @Nullable
    private static Instant instant(@Nullable String text) {
        return text == null ? null : Instant.parse(text);
    }

    /** A step, goal or dream as it was before the move. */
    private record Tracked(Object parent, String status, @Nullable String completedAt, BigDecimal progress) {

        RecordState state() {
            Map<String, String> before = new LinkedHashMap<>();
            before.put(STATUS, status);
            before.put(COMPLETED_AT, completedAt);
            before.put(PROGRESS, progress.toPlainString());
            return new RecordState(kindOf(parent), idOf(parent), true, before, Map.of(STATUS, statusOf(parent)));
        }
    }
}
