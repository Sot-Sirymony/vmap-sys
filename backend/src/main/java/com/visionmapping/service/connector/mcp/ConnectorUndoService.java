package com.visionmapping.service.connector.mcp;

import org.jspecify.annotations.Nullable;
import com.visionmapping.dto.request.GrowthRequests;
import com.visionmapping.dto.request.ArchiveRequests;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;

/**
 * V72.1 (FR-72.1-27, FR-72.1-29, BR-72.1-06): undoes a change made through
 * Claude in the last 7 days, from Claude or from Account → Connected apps.
 * Only the fields the change set are put back, and only while they still
 * hold the values it set: a later change, in Claude or in the app, is never
 * overwritten. An applied preview is undone as a whole, or not at all.
 * V73 (FR-73-09, D-73-04): catalogue kinds too. An added record with no
 * archive is taken away with the app's own removal (a follow-up, a contact
 * log entry, a synergy link); a reflection edit is never undone, because its
 * text is not kept.
 */
@Service
@RequiredArgsConstructor
public class ConnectorUndoService {

    public static final Duration UNDO_WINDOW = Duration.ofDays(7);
    static final String UNDO_REASON = "Undone: added through Claude";
    /** V102: the records a restore brought back, kept in the change's before values. */
    static final String RESTORED_RECORDS = "restoredRecords";
    /** V102: the group an archive made, kept in the change's before values. */
    static final String ARCHIVE_GROUP = "archiveGroup";
    static final Set<String> UNDOABLE = Set.of("updated", "progress", "reordered", "added", "archived", "restored",
            McpPlanOps.PATH);

    private final ConnectorChangeRepository changes;
    private final McpRecords records;
    private final McpRecordMerge merge;
    private final McpPlanOps ops;
    private final McpSupport support;
    private final EntityLookup lookup;
    private final McpCatalog catalog;
    private final Clock clock;

    /** Whether a change can still be undone: under 7 days old, not undone, and of a kind that can be. */
    public static boolean canUndo(ConnectorChange change, Instant now) {
        return change.getUndoneAt() == null && undoable(change)
                && change.getChangedAt().isAfter(now.minus(UNDO_WINDOW));
    }

    /** V147 (FR-147-15): a backup path changed before V147 kept no old values. */
    private static boolean undoable(ConnectorChange change) {
        return UNDOABLE.contains(change.getAction())
                && !(McpPlanOps.PATH.equals(change.getAction()) && change.getBeforeValues() == null);
    }

    /** What was undone. */
    public record Undone(int changes, List<String> items, String batch) {

        public Undone {
            items = com.visionmapping.util.Copies.list(items);
        }
    }

    @Transactional
    public Undone undo(Long changeId) {
        Long userId = lookup.userId();
        ConnectorChange change = changes.findByIdAndUserId(changeId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("No change made through Claude has the id " + changeId + "."));
        Instant now = clock.instant();
        if (change.getUndoneAt() != null) {
            throw new BusinessRuleException("This change was already undone.");
        }
        if (!undoable(change)) {
            throw new BusinessRuleException(change.getAction().equals("focused")
                    ? "Today's focus is changed in the app: open Today and remove the item there."
                    : "This change cannot be undone here. Change it in the app.");
        }
        if (!change.getChangedAt().isAfter(now.minus(UNDO_WINDOW))) {
            throw new BusinessRuleException("Only changes from the last 7 days can be undone. Change it in the app.");
        }
        List<ConnectorChange> group = change.getBatchId() == null ? List.of(change)
                : changes.findByUserIdAndBatchIdOrderByIdDesc(userId, change.getBatchId());
        for (ConnectorChange each : group) {
            refuseIfChangedLater(userId, each);
        }
        List<String> items = new ArrayList<>();
        for (ConnectorChange each : group) {
            if (each.getUndoneAt() == null) {
                revert(each);
                support.evictCaches();
                each.setUndoneAt(now);
                items.add(Objects.requireNonNullElse(each.getRecordCode(), kindLabel(each.getRecordKind())));
            }
        }
        return new Undone(items.size(), items, Objects.requireNonNullElse(change.getBatchId(), ""));
    }

    /**
     * V90 (FR-90-26): puts back one change of a batch on its own, so one that
     * was changed again since does not hold back the others. False when it was
     * already undone.
     */
    @Transactional
    public boolean undoOne(Long changeId) {
        ConnectorChange change = changes.findByIdAndUserId(changeId, lookup.userId())
                .orElseThrow(() -> new ResourceNotFoundException("No change made through Claude has the id " + changeId + "."));
        if (change.getUndoneAt() != null) {
            return false;
        }
        if (!canUndo(change, clock.instant())) {
            throw new BusinessRuleException("This change cannot be undone here. Change it in the app.");
        }
        refuseIfChangedLater(change.getUserId(), change);
        revert(change);
        support.evictCaches();
        change.setUndoneAt(clock.instant());
        return true;
    }

    private void refuseIfChangedLater(Long userId, ConnectorChange change) {
        for (ConnectorChange later : changes.findLaterChanges(userId, change.getRecordKind(), change.getRecordId(), change.getId())) {
            if (change.getBatchId() == null || !change.getBatchId().equals(later.getBatchId())) {
                throw new BusinessRuleException("Not undone: " + label(change) + " was changed again after this, by change "
                        + later.getId() + " (" + later.getTool() + "). Undo that change first.");
            }
        }
    }

    private void revert(ConnectorChange change) {
        McpCatalogKind catalogKind = catalog.byStore(change.getRecordKind());
        if (catalogKind != null) {
            revertCatalog(change, catalogKind);
            return;
        }
        McpKind kind = McpKind.valueOf(change.getRecordKind());
        Long id = change.getRecordId();
        switch (change.getAction()) {
            case "updated" -> revertFields(change, kind, id);
            case "progress" -> revertProgress(change, kind, id);
            case McpPlanOps.PATH -> revertPath(change, kind, id);
            case "reordered" -> revertOrder(change, kind, id);
            case "added" -> revertAdd(change, kind, id);
            case "archived" -> {
                String group = merge.read(change.getBeforeValues()).path(ARCHIVE_GROUP).asString(null);
                if (group != null) {
                    // V102: the whole group, also when the person brought back a part of it since.
                    records.archives().restoreGroup(group);
                } else if (records.archived(records.get(kind, id))) {
                    records.restore(kind, id);
                }
            }
            case "restored" -> revertRestore(change, kind, id);
            default -> throw new BusinessRuleException("This change cannot be undone here.");
        }
    }

    /** V102 (FR-102-27, FR-102-28): archives again exactly the records that came back, with their groups and reasons. */
    private void revertRestore(ConnectorChange change, McpKind kind, Long id) {
        JsonNode restored = merge.read(change.getBeforeValues()).path(RESTORED_RECORDS);
        if (!restored.isArray() || restored.isEmpty()) {
            // A restore from before V102 brought back this one record.
            records.archive(kind, id, UNDO_REASON);
            return;
        }
        List<ArchiveRequests.Record> list = new ArrayList<>();
        restored.forEach(node -> list.add(new ArchiveRequests.Record(ArchivedKind.valueOf(node.path("kind").asString()),
                node.path("id").asLong(0), node.path("group").asString(null), node.path("reason").asString(null))));
        records.archives().undoRestore(new ArchiveRequests.UndoRestore(list));
    }

    private void revertFields(ConnectorChange change, McpKind kind, Long id) {
        Object current = records.get(kind, id);
        JsonNode after = merge.read(change.getAfterValues());
        requireStill(change, current, after);
        Map<String, JsonNode> before = new LinkedHashMap<>();
        merge.read(change.getBeforeValues()).properties().forEach(entry -> before.put(entry.getKey(), entry.getValue()));
        JsonNode place = before.remove(McpPlanOps.PLACE);
        JsonNode released = before.remove(McpPlanOps.RELEASED_TASK);
        refuseIfPlaceWouldBeLost(kind, current, before);
        Object request = support.valid(merge.merge(current, Objects.requireNonNull(records.requestType(kind)), before));
        records.update(kind, id, request, before);
        if (place != null) {
            ops.putBackPlace(kind, id, place.isNull() ? null : place.asInt());
        }
        if (released != null) {
            records.blockAgain(released.path("id").asLong(0), released.path("reason").asString(""));
        }
    }

    /** V151 (BR-151-04): an obstacle on a step or task cannot go back to having no place, as in the app. */
    private static void refuseIfPlaceWouldBeLost(McpKind kind, Object current, Map<String, JsonNode> before) {
        if (kind == McpKind.OBSTACLE && current instanceof ObstacleResponse obstacle && !obstacle.placementExempt()
                && isNull(before, "relatedStepId") && (obstacle.relatedTaskId() == null || isNull(before, "relatedTaskId"))) {
            throw new BusinessRuleException("Not undone: an obstacle that is on a step or task cannot go back to having no place. "
                    + "Move it with update_obstacle instead.");
        }
    }

    private static boolean isNull(Map<String, JsonNode> values, String field) {
        JsonNode value = values.get(field);
        return value != null && value.isNull();
    }

    private void revertProgress(ConnectorChange change, McpKind kind, Long id) {
        requireStill(change, records.get(kind, id), merge.read(change.getAfterValues()));
        JsonNode before = merge.read(change.getBeforeValues());
        Object current = records.get(kind, id);
        boolean wasCustom = before.has("progressCustom") ? before.get("progressCustom").asBoolean(false)
                : merge.value(current, "progressCustom").asBoolean(false);
        BigDecimal percent = before.has("progressPercent") && !before.get("progressPercent").isNull()
                ? before.get("progressPercent").decimalValue() : merge.value(current, "progressPercent").decimalValue();
        ops.setProgress(kind, id, wasCustom ? percent : null);
    }

    /** V147 (FR-147-15): the step's backup path, switch sign, path in use and planned week as they were. */
    private void revertPath(ConnectorChange change, McpKind kind, Long id) {
        requireStill(change, records.get(kind, id), merge.read(change.getAfterValues()));
        JsonNode before = merge.read(change.getBeforeValues());
        records.updatePath(id, support.valid(new GrowthRequests.StepPathRequest(was(before, "backupPath"), was(before, "switchTrigger"),
                was(before, "activePath"), was(before, "plannedWeek"))));
    }

    /** The old value, "" when it was empty, or null when this change did not touch the field. */
    @Nullable
    private static String was(JsonNode before, String field) {
        return before.has(field) ? before.get(field).asString("") : null;
    }

    private void revertOrder(ConnectorChange change, McpKind kind, Long id) {
        List<Long> before = ids(merge.read(change.getBeforeValues()).path(McpPlanOps.ORDER));
        List<Long> after = ids(merge.read(change.getAfterValues()).path(McpPlanOps.ORDER));
        if (!ops.childIds(kind, id).equals(after)) {
            throw new BusinessRuleException("Not undone: the order under " + label(change) + " was changed in the app since.");
        }
        ops.saveOrder(kind, id, before);
    }

    private void revertAdd(ConnectorChange change, McpKind kind, Long id) {
        Object added = records.get(kind, id);
        if (kind == McpKind.PROGRESS && change.getAfterValues() != null) {
            // A progress note also set the task's progress: put it back while the task still has it.
            Long taskId = merge.value(added, "relatedTaskId").asLong(0);
            Object task = records.get(McpKind.TASK, taskId);
            JsonNode after = merge.read(change.getAfterValues());
            requireStill(change, task, after);
            Map<String, JsonNode> before = new LinkedHashMap<>();
            merge.read(change.getBeforeValues()).properties().forEach(entry -> before.put(entry.getKey(), entry.getValue()));
            if (!before.isEmpty()) {
                records.update(McpKind.TASK, taskId, support.valid(merge.merge(task, Objects.requireNonNull(
                        records.requestType(McpKind.TASK)), before)));
            }
        }
        if (!records.archived(added)) {
            records.archive(kind, id, UNDO_REASON);
        }
    }

    private void revertCatalog(ConnectorChange change, McpCatalogKind kind) {
        Long id = change.getRecordId();
        switch (change.getAction()) {
            case "updated" -> {
                requireStill(change, catalog.requestShape(kind, catalog.get(kind, id)), merge.read(change.getAfterValues()));
                Map<String, JsonNode> before = new LinkedHashMap<>();
                merge.read(change.getBeforeValues()).properties().forEach(entry -> before.put(entry.getKey(), entry.getValue()));
                catalog.revertFields(kind, id, before);
            }
            case "added" -> {
                if (kind.canArchive()) {
                    if (!catalogArchived(kind, id)) {
                        Objects.requireNonNull(kind.archive()).accept(id);
                    }
                } else if (kind.remove() != null) {
                    kind.remove().accept(id);
                } else {
                    throw new BusinessRuleException("A " + kind.label() + " cannot be taken away here. Change it in the app.");
                }
            }
            case "archived" -> {
                if (catalogArchived(kind, id)) {
                    Objects.requireNonNull(kind.restore(), "restore").accept(id);
                }
            }
            case "restored" -> Objects.requireNonNull(kind.archive(), "archive").accept(id);
            default -> throw new BusinessRuleException("This change cannot be undone here.");
        }
    }

    private boolean catalogArchived(McpCatalogKind kind, Long id) {
        Object record = catalog.find(kind, id);
        return record == null || merge.value(record, "archived").asBoolean(false);
    }

    private String kindLabel(String recordKind) {
        McpCatalogKind catalogKind = catalog.byStore(recordKind);
        return catalogKind != null ? catalogKind.label() : McpKind.valueOf(recordKind).label();
    }

    /** BR-72.1-06: every field the change set must still hold the value it set. */
    private void requireStill(ConnectorChange change, Object current, JsonNode after) {
        List<String> changedSince = new ArrayList<>();
        after.properties().forEach(entry -> {
            if (!McpRecordMerge.sameField(entry.getKey(), merge.value(current, entry.getKey()), entry.getValue())) {
                changedSince.add(McpSupport.snake(entry.getKey()));
            }
        });
        if (!changedSince.isEmpty()) {
            throw new BusinessRuleException("Not undone: " + label(change) + " was changed in the app since ("
                    + String.join(", ", changedSince) + "). Change it there instead.");
        }
    }

    private static List<Long> ids(JsonNode array) {
        List<Long> ids = new ArrayList<>();
        array.forEach(node -> ids.add(node.asLong(0)));
        return ids;
    }

    private String label(ConnectorChange change) {
        return change.getRecordCode() != null ? change.getRecordCode()
                : kindLabel(change.getRecordKind()) + " " + change.getRecordId();
    }
}
