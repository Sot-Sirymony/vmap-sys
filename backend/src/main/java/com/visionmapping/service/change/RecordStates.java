package com.visionmapping.service.change;

import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/** V103 (FR-103-06): reads the values a change can touch, and puts them back. */
final class RecordStates {

    private RecordStates() {
    }

    static Map<String, String> of(Object record) {
        Map<String, String> state = new LinkedHashMap<>();
        if (record instanceof TaskItem task) {
            put(state, "status", task.getStatus());
            put(state, "priority", task.getPriority());
            put(state, "date", task.getDueDate());
            state.put("progress", task.getProgressPercent().stripTrailingZeros().toPlainString());
            put(state, "completedAt", task.getCompletedAt());
            put(state, "startedAt", task.getStartedAt());
            put(state, "blockerReason", task.getBlockerReason());
            put(state, "blockedCount", task.getBlockedCount());
            put(state, "archived", task.isArchived());
        } else if (record instanceof VisionStep step) {
            put(state, "status", step.getStatus());
            put(state, "priority", step.getPriority());
            put(state, "date", step.getTargetDate());
            put(state, "completedAt", step.getCompletedAt());
            put(state, "manualOverride", step.isManualProgressOverride());
            put(state, "reschedules", step.getOverdueReschedules());
            put(state, "archived", step.isArchived());
        } else if (record instanceof Goal goal) {
            put(state, "status", goal.getStatus());
            put(state, "priority", goal.getPriority());
            put(state, "date", goal.getTargetDate());
            put(state, "manualOverride", goal.isManualProgressOverride());
            put(state, "archived", goal.isArchived());
        } else if (record instanceof Dream dream) {
            put(state, "status", dream.getStatus());
            put(state, "priority", dream.getPriority());
            put(state, "date", dream.getTargetDate());
            put(state, "gateClearedAt", dream.getDecisionGateClearedAt());
            put(state, "archived", dream.isArchived());
        } else if (record instanceof Obstacle obstacle) {
            put(state, "status", obstacle.getStatus());
            put(state, "severity", obstacle.getSeverity());
            put(state, "resolvedAt", obstacle.getResolvedAt());
            put(state, "rootCause", obstacle.getRootCause());
            put(state, "archived", obstacle.isArchived());
        } else if (record instanceof Partner partner) {
            put(state, "status", partner.getStatus());
            put(state, "vettedAt", partner.getVettedAt());
            put(state, "archived", partner.isArchived());
        }
        return state;
    }

    /** Puts a record itself back. A task's history and roll-up are the caller's. */
    static void putBack(Object record, Map<String, String> old) {
        if (record instanceof TaskItem task) {
            task.setPriority(Priority.valueOf(old.get("priority")));
            task.setDueDate(date(old.get("date")));
            task.putBack(WorkStatus.valueOf(old.get("status")), new BigDecimal(old.get("progress")).setScale(2),
                    instant(old.get("completedAt")), instant(old.get("startedAt")), old.get("blockerReason"),
                    Integer.parseInt(old.get("blockedCount")));
        } else if (record instanceof VisionStep step) {
            step.setPriority(Priority.valueOf(old.get("priority")));
            step.setTargetDate(date(old.get("date")));
            step.setOverdueReschedules(Integer.parseInt(old.get("reschedules")));
            step.setManualProgressOverride(Boolean.parseBoolean(old.get("manualOverride")));
            step.putBackStatus(WorkStatus.valueOf(old.get("status")), instant(old.get("completedAt")));
        } else if (record instanceof Goal goal) {
            goal.setPriority(Priority.valueOf(old.get("priority")));
            goal.setTargetDate(date(old.get("date")));
            goal.setManualProgressOverride(Boolean.parseBoolean(old.get("manualOverride")));
            goal.changeStatus(WorkStatus.valueOf(old.get("status")));
        } else if (record instanceof Dream dream) {
            dream.setPriority(Priority.valueOf(old.get("priority")));
            dream.setTargetDate(date(old.get("date")));
            dream.setDecisionGateClearedAt(instant(old.get("gateClearedAt")));
            dream.changeStatus(DreamStatus.valueOf(old.get("status")));
        } else if (record instanceof Obstacle obstacle) {
            obstacle.setSeverity(Severity.valueOf(old.get("severity")));
            obstacle.setRootCause(old.get("rootCause"));
            obstacle.setStatus(ObstacleStatus.valueOf(old.get("status")));
            obstacle.setResolvedAt(instant(old.get("resolvedAt")));
        } else if (record instanceof Partner partner) {
            partner.setStatus(PartnerStatus.valueOf(old.get("status")));
            partner.setVettedAt(instant(old.get("vettedAt")));
        }
    }

    private static void put(Map<String, String> state, String key, @Nullable Object value) {
        state.put(key, value == null ? null : value.toString());
    }

    @Nullable
    private static LocalDate date(@Nullable String text) {
        return text == null ? null : LocalDate.parse(text);
    }

    @Nullable
    private static Instant instant(@Nullable String text) {
        return text == null ? null : Instant.parse(text);
    }
}
