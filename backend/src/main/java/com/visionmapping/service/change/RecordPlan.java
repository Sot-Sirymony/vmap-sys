package com.visionmapping.service.change;

import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.RecordResponses;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ProgressCalculator;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** V103: finds the current person's records and what stands above them. */
@Component
@RequiredArgsConstructor
class RecordPlan {

    private final EntityLookup lookup;
    private final RecordResponses responses;
    private final TaskItemService taskItemService;
    private final ProgressCalculator progress;
    private final EntityManager entityManager;

    /** The record, or the same "not found" for another person's as for none (NFR-103-02). */
    Object find(RecordKind kind, Long id) {
        return switch (kind) {
            case TASK -> lookup.task(id);
            case STEP -> lookup.step(id);
            case GOAL -> lookup.goal(id);
            case DREAM -> lookup.dream(id);
            case OBSTACLE -> lookup.obstacle(id);
            case PARTNER -> lookup.partner(id);
        };
    }

    Object response(Object record) {
        return responses.of(record);
    }

    /** The goal a change can roll up into, read without loading anything, so that it can be locked first. */
    @Nullable
    Long goalIdOf(RecordKind kind, Long id) {
        String query = switch (kind) {
            case TASK -> "select t.step.goal.id from TaskItem t where t.id = :id and t.user.id = :user";
            case STEP -> "select s.goal.id from VisionStep s where s.id = :id and s.user.id = :user";
            case GOAL -> "select g.id from Goal g where g.id = :id and g.user.id = :user";
            case OBSTACLE -> "select t.step.goal.id from Obstacle o join o.relatedTask t where o.id = :id and o.user.id = :user";
            case DREAM, PARTNER -> null;
        };
        if (query == null) {
            return null;
        }
        return entityManager.createQuery(query, Long.class)
                .setParameter("id", id)
                .setParameter("user", lookup.userId())
                .getResultStream()
                .findFirst()
                .orElse(null);
    }

    /** The step and goal above a task or step. */
    List<Object> ancestors(Object record) {
        if (record instanceof TaskItem task) {
            return List.of(task.getStep(), task.getStep().getGoal());
        }
        if (record instanceof VisionStep step) {
            return List.of(step.getGoal());
        }
        return List.of();
    }

    String keyOf(Object record) {
        return record instanceof VisionStep step ? RecordKind.STEP + ":" + step.getId()
                : RecordKind.GOAL + ":" + ((Goal) record).getId();
    }

    /** The history, log and roll-up that go with a value put back. {@code undone} is how the record was just before. */
    void afterUndo(Object record, Map<String, String> undone) {
        if (record instanceof TaskItem task) {
            taskItemService.afterUndo(task, WorkStatus.valueOf(undone.get("status")),
                    new BigDecimal(undone.get("progress")).setScale(2));
        } else if (record instanceof VisionStep step) {
            progress.refreshAfterArchiveChange(List.of(step), List.of(step.getGoal()));
        }
    }
}
