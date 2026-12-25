package com.visionmapping.service.change;

import com.visionmapping.dto.request.RecordChangeRequests;
import com.visionmapping.dto.response.RecordChangeResponse;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V103: one transaction for each record. The goal above it is locked first, so
 * two changes in the same step at the same moment leave the right progress on
 * the step and the goal (NFR-103-03).
 */
@Component
public class RecordChanges {

    private static final Logger LOG = LoggerFactory.getLogger(RecordChanges.class);
    private static final String FAILED = "This record could not be saved. Try again.";

    private final RecordChanger changer;
    private final RecordPlan plan;
    private final UndoEntries undoEntries;
    private final EntityManager entityManager;
    private final TransactionTemplate transaction;

    RecordChanges(RecordChanger changer, RecordPlan plan, UndoEntries undoEntries, EntityManager entityManager,
                  PlatformTransactionManager transactionManager) {
        this.changer = changer;
        this.plan = plan;
        this.undoEntries = undoEntries;
        this.entityManager = entityManager;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    public RecordChangeResponse.RecordResult apply(RecordChangeRequests.FieldChange change, RecordChangeRequests.RecordChangeBatch request, Long userId) {
        try {
            return transaction.execute(status -> applyInTransaction(change, request, userId));
        } catch (ChangeRefused refused) {
            return refused(change.kind(), change.id(), refused.code(), refused.getMessage(), refused.current(), refused.suggestion());
        } catch (ResourceNotFoundException missing) {
            return new RecordChangeResponse.RecordResult(change.kind(), change.id(), false, null, List.of(), "NOT_FOUND",
                    missing.getMessage(), null, null, null, null);
        } catch (BusinessRuleException rule) {
            return refused(change.kind(), change.id(), "RULE", rule.getMessage(), null, null);
        } catch (DataAccessException error) {
            LOG.warn("A record change could not be saved", error);
            return refused(change.kind(), change.id(), "FAILED", FAILED, null, null);
        }
    }

    private RecordChangeResponse.RecordResult applyInTransaction(RecordChangeRequests.FieldChange change,
                                                           RecordChangeRequests.RecordChangeBatch request, Long userId) {
        lockGoal(change.kind(), change.id());
        Object record = plan.find(change.kind(), change.id());
        List<Tracked> tracked = track(change.kind(), change.id(), record);
        changer.change(change, record, request);
        entityManager.flush();
        List<RecordState> states = new ArrayList<>();
        List<RecordChangeResponse.RelatedRecord> related = new ArrayList<>();
        for (int index = 0; index < tracked.size(); index++) {
            Tracked one = tracked.get(index);
            Map<String, String> after = RecordStates.of(one.record());
            if (after.equals(one.before())) {
                continue;
            }
            states.add(new RecordState(one.kind(), one.id(), one.parent(), one.before(), after));
            if (index > 0) {
                related.add(new RecordChangeResponse.RelatedRecord(one.kind(), one.id(), plan.response(one.record())));
            }
        }
        // The record itself must lead the entry, also when only what hangs on it moved.
        String undo = states.isEmpty() ? null : undoEntries.write(new UndoEntries.Entry(userId, states));
        return new RecordChangeResponse.RecordResult(change.kind(), change.id(), true, plan.response(record), related,
                null, null, null, null, warning(change, record), undo);
    }

    public List<RecordChangeResponse.RecordResult> undo(List<String> texts, Long userId) {
        List<UndoEntries.Entry> entries = texts.stream().map(text -> undoEntries.read(text, userId)).toList();
        // A step or goal completed by any of these changes opens again with whichever of them is undone.
        Map<String, RecordState> completed = new LinkedHashMap<>();
        for (UndoEntries.Entry entry : entries) {
            for (RecordState state : entry.states()) {
                if (state.parent() && !WorkStatus.COMPLETED.name().equals(state.before().get("status"))
                        && WorkStatus.COMPLETED.name().equals(state.after().get("status"))) {
                    completed.putIfAbsent(state.kind() + ":" + state.id(), state);
                }
            }
        }
        List<RecordChangeResponse.RecordResult> results = new ArrayList<>();
        for (int index = entries.size() - 1; index >= 0; index--) {
            results.add(undoOne(entries.get(index), completed));
        }
        Collections.reverse(results);
        return results;
    }

    private RecordChangeResponse.RecordResult undoOne(UndoEntries.Entry entry, Map<String, RecordState> completed) {
        RecordState first = entry.states().get(0);
        try {
            return transaction.execute(status -> undoInTransaction(entry, completed));
        } catch (ChangeRefused refused) {
            return refused(first.kind(), first.id(), refused.code(), refused.getMessage(), null, null);
        } catch (ResourceNotFoundException missing) {
            return new RecordChangeResponse.RecordResult(first.kind(), first.id(), false, null, List.of(), "NOT_FOUND",
                    missing.getMessage(), null, null, null, null);
        } catch (DataAccessException error) {
            LOG.warn("A record change could not be undone", error);
            return refused(first.kind(), first.id(), "FAILED", FAILED, null, null);
        }
    }

    private RecordChangeResponse.RecordResult undoInTransaction(UndoEntries.Entry entry, Map<String, RecordState> completed) {
        RecordState first = entry.states().get(0);
        entry.states().forEach(state -> lockGoal(state.kind(), state.id()));
        List<Object> records = entry.states().stream().map(state -> plan.find(state.kind(), state.id())).toList();
        for (int index = 0; index < records.size(); index++) {
            RecordState state = entry.states().get(index);
            if (!state.parent() && !state.stillAs(RecordStates.of(records.get(index)))) {
                throw new ChangeRefused("CHANGED_ELSEWHERE", "This record was changed again, so it was not undone.");
            }
        }
        List<RecordChangeResponse.RelatedRecord> related = new ArrayList<>();
        for (int index = 0; index < records.size(); index++) {
            RecordState state = entry.states().get(index);
            Object record = records.get(index);
            if (state.parent()) {
                continue;
            }
            Map<String, String> now = RecordStates.of(record);
            RecordStates.putBack(record, state.before());
            plan.afterUndo(record, now);
        }
        for (int index = 0; index < records.size(); index++) {
            RecordState state = entry.states().get(index);
            if (state.parent()) {
                RecordState earliest = completed.getOrDefault(state.kind() + ":" + state.id(), state);
                reopen(records.get(index), state, earliest);
            }
        }
        for (Object ancestor : plan.ancestors(records.get(0))) {
            RecordState earliest = completed.get(plan.keyOf(ancestor));
            if (earliest != null) {
                reopen(ancestor, earliest, earliest);
            }
        }
        entityManager.flush();
        for (int index = 1; index < records.size(); index++) {
            related.add(new RecordChangeResponse.RelatedRecord(entry.states().get(index).kind(), entry.states().get(index).id(),
                    plan.response(records.get(index))));
        }
        return new RecordChangeResponse.RecordResult(first.kind(), first.id(), true, plan.response(records.get(0)), related,
                null, null, null, null, null, null);
    }

    /** Puts a step's or goal's status back, only where it is still as the change left it. */
    private static void reopen(Object parent, RecordState left, RecordState earliest) {
        if (!java.util.Objects.equals(RecordStates.of(parent).get("status"), left.after().get("status"))) {
            return;
        }
        WorkStatus status = WorkStatus.valueOf(earliest.before().get("status"));
        String completedAt = earliest.before().get("completedAt");
        if (parent instanceof VisionStep step) {
            step.putBackStatus(status, completedAt == null ? null : java.time.Instant.parse(completedAt));
        } else if (parent instanceof Goal goal) {
            goal.changeStatus(status);
        }
    }

    private List<Tracked> track(RecordKind kind, Long id, Object record) {
        List<Tracked> tracked = new ArrayList<>();
        tracked.add(Tracked.of(kind, id, false, record));
        TaskItem released = record instanceof Obstacle obstacle ? obstacle.getRelatedTask() : null;
        if (released != null) {
            tracked.add(Tracked.of(RecordKind.TASK, released.getId(), false, released));
        }
        for (Object ancestor : plan.ancestors(released == null ? record : released)) {
            if (ancestor instanceof VisionStep step) {
                tracked.add(Tracked.of(RecordKind.STEP, step.getId(), true, step));
            } else if (ancestor instanceof Goal goal) {
                tracked.add(Tracked.of(RecordKind.GOAL, goal.getId(), true, goal));
            }
        }
        return tracked;
    }

    private void lockGoal(RecordKind kind, Long id) {
        Long goalId = plan.goalIdOf(kind, id);
        if (goalId != null) {
            entityManager.find(Goal.class, goalId, LockModeType.PESSIMISTIC_WRITE);
        }
    }

    /** A task moved past its step's date is saved, with a note (table 6.5). */
    private static RecordChangeResponse.@Nullable ChangeWarning warning(RecordChangeRequests.FieldChange change, Object record) {
        if (change.field() == com.visionmapping.entity.enums.RecordField.DATE && record instanceof TaskItem task) {
            LocalDate stepDate = task.getStep().getTargetDate();
            if (stepDate != null && task.getDueDate() != null && task.getDueDate().isAfter(stepDate)) {
                return new RecordChangeResponse.ChangeWarning("AFTER_STEP_DATE", task.getStep().getId(), stepDate.toString());
            }
        }
        return null;
    }

    private RecordChangeResponse.RecordResult refused(RecordKind kind, Long id, String code, String reason,
                                                @Nullable String current, @Nullable String suggestion) {
        Object record = transaction.execute(status -> plan.response(plan.find(kind, id)));
        return new RecordChangeResponse.RecordResult(kind, id, false, record, List.of(), code, reason, current, suggestion, null, null);
    }

    private record Tracked(RecordKind kind, Long id, boolean parent, Object record, Map<String, String> before) {

        Tracked {
            before = Copies.map(before);
        }

        static Tracked of(RecordKind kind, Long id, boolean parent, Object record) {
            return new Tracked(kind, id, parent, record, RecordStates.of(record));
        }
    }
}
