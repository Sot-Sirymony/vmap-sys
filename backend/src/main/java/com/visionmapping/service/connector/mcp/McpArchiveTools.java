package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.archive;
import static com.visionmapping.service.connector.mcp.McpTool.read;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import com.visionmapping.dto.response.ArchiveImpactResponse;
import com.visionmapping.dto.response.RestoreImpactResponse;
import com.visionmapping.dto.response.RestoreResultResponse;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V72.1 phase 4 (FR-72.1-25 to 28): archive and restore, behind the
 * {@code plan.archive} scope, and undo of any change made through Claude in
 * the last 7 days. Nothing is ever deleted (BR-72.1-02).
 */
@Component
@RequiredArgsConstructor
public class McpArchiveTools implements McpToolProvider {

    static final String INCLUDE_BELOW = "include_below";
    static final int MAX_ARCHIVES_PER_HOUR = 20;
    static final List<String> KINDS = List.of("vision_area", "dream", "goal", "step", "task", "obstacle", "helper",
            "partner", "message", "review");

    private final McpSupport support;
    private final ConnectorUndoService undo;
    private final ConnectorChangeRepository changes;
    private final EntityLookup lookup;
    private final McpCatalog catalog;

    @Override
    public int order() {
        return 40;
    }

    @Override
    public List<McpTool> tools() {
        Map<String, Object> target = Map.of(
                "item", prop("string", "The item's code, such as D-007, G-003 or P-002."),
                "kind", enumProp("Instead of a code: the kind of item, with id.", KINDS),
                "id", prop("integer", "Instead of a code: the item's id, for obstacles, messages and reviews."),
                "record_kind", prop("string", "For a record kind from describe_kinds (such as habit or saved_report): "
                        + "its name, with id or item."));
        Map<String, Object> archiveFields = new LinkedHashMap<>(target);
        archiveFields.put("confirmed", prop("boolean", "true after the user saw what goes with it and agreed."));
        archiveFields.put("reason", prop("string", "Optional: why it is archived."));
        Map<String, Object> restoreFields = new LinkedHashMap<>(target);
        restoreFields.put(INCLUDE_BELOW, prop("boolean", "Only after the user answered: true also restores what is still archived under "
                + "the item, false restores without it."));
        return List.of(
                archive("archive_item", "Archive an item",
                        "Archives a vision area, dream, goal, step, task, obstacle, helper, partner, message or review, as the app does. "
                                + "Archiving a parent first answers how many goals, steps and tasks go with it: show that to the user and "
                                + "call again with confirmed: true only if they agree. restore_item brings all of it back.",
                        schema(archiveFields, List.of()),
                        this::archiveItem),
                archive("restore_item", "Restore an item",
                        "Brings back an archived item and everything that was archived together with it. Ask the user before calling. "
                                + "For an item where that is not known it first answers restored: false with the numbers: ask the user, "
                                + "then call again with include_below.",
                        schema(restoreFields, List.of()),
                        this::restoreItem),
                write("undo_change", "Undo a change",
                        "Undoes one change made through Claude in the last 7 days, from list_my_changes. A saved timeline is undone "
                                + "as a whole. Refused if the item was changed again since. Ask the user before calling.",
                        schema(Map.of("change_id", prop("integer", "The change id from list_my_changes.")), List.of("change_id")),
                        this::undoChange),
                read("list_my_changes", "Changes made through Claude",
                        "The changes made through Claude in the last 7 days, newest first, with change ids for undo_change.",
                        schema(Map.of(), List.of()),
                        this::listMyChanges));
    }

    private McpRecords.Found target(JsonNode args) {
        String code = optionalText(args, "item");
        if (code != null) {
            return support.records().findByCode(code);
        }
        String kind = optionalText(args, "kind");
        if (kind == null || !args.hasNonNull("id")) {
            throw new McpToolException("Give the item's code, or kind and id.");
        }
        McpKind parsed = McpKind.parse(kind);
        if (parsed == McpKind.PROGRESS) {
            throw new McpToolException("Progress notes are not archived here.");
        }
        return new McpRecords.Found(parsed, support.records().get(parsed, requiredLong(args, "id")));
    }

    private Object archiveItem(JsonNode args) {
        if (optionalText(args, "record_kind") != null) {
            return archiveRecord(args, true);
        }
        McpRecords.Found found = target(args);
        Long id = support.records().id(found.record());
        if (support.records().archived(found.record())) {
            throw new McpToolException("It is already archived.");
        }
        ArchiveImpactResponse impact = support.records().impact(found.kind(), id);
        long children = impact == null ? 0 : impact.dreams() + impact.goals() + impact.steps() + impact.tasks();
        if (children > 0 && !Boolean.TRUE.equals(optionalBoolean(args, "confirmed"))) {
            Map<String, Object> answer = new LinkedHashMap<>();
            answer.put("archived", false);
            answer.put("goes_with_it", impact);
            answer.put("next", "Tell the user what goes with it. Call again with confirmed: true only if they agree.");
            return answer;
        }
        Instant hourAgo = support.clock().instant().minus(Duration.ofHours(1));
        if (changes.countByUserIdAndActionAndChangedAtAfter(lookup.userId(), "archived", hourAgo) >= MAX_ARCHIVES_PER_HOUR) {
            throw new McpToolException("At most " + MAX_ARCHIVES_PER_HOUR + " archives an hour through Claude. Try again later, "
                    + "or archive in the app.");
        }
        support.records().archive(found.kind(), id, optionalText(args, "reason"));
        ArchivedKind groupKind = McpRecords.groupKind(found.kind());
        String group = groupKind == null ? null : support.records().archives().groupOf(groupKind, id);
        McpRecordMerge.Diff mark = group == null ? null
                : new McpRecordMerge.Diff(Map.of(ConnectorUndoService.ARCHIVE_GROUP, support.merge().tree(group)), Map.of());
        ConnectorChange change = support.recordChange("archive_item", found.kind().name(), id, support.records().code(found.record()),
                "archived", mark, null);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("archived", support.summary(found.kind(), support.records().get(found.kind(), id)));
        if (impact != null) {
            answer.put("went_with_it", impact);
        }
        answer.put("undo", "restore_item brings " + (children > 0 ? "all of it" : "it") + " back; undo_change " + change.getId()
                + " does too.");
        return answer;
    }

    private Object restoreItem(JsonNode args) {
        if (optionalText(args, "record_kind") != null) {
            return archiveRecord(args, false);
        }
        McpRecords.Found found = target(args);
        Long id = support.records().id(found.record());
        if (!support.records().archived(found.record())) {
            throw new McpToolException("It is not archived.");
        }
        ArchivedKind group = McpRecords.groupKind(found.kind());
        if (group != null) {
            return restoreGroup(args, found, group, id);
        }
        support.records().restore(found.kind(), id);
        support.recordChange("restore_item", found.kind().name(), id, support.records().code(found.record()), "restored", null, null);
        return Map.of("restored", support.summary(found.kind(), support.records().get(found.kind(), id)));
    }

    /**
     * V102 (FR-102-11): the app's own rule. For an item whose group is not
     * known the person decides, not Claude: it answers with the numbers first.
     */
    private Object restoreGroup(JsonNode args, McpRecords.Found found, ArchivedKind group, Long id) {
        Boolean includeBelow = optionalBoolean(args, INCLUDE_BELOW);
        RestoreImpactResponse impact = support.records().archives().restoreImpact(group, id);
        Map<String, Object> answer = new LinkedHashMap<>();
        if (impact.ask() && includeBelow == null) {
            answer.put("restored", false);
            answer.put("comes_back", impact.comesBack());
            answer.put("also_archived_under_it", impact.staysBelow());
            answer.put("ask_the_user", List.of("Archived records under it stay archived (" + impact.staysBelow().total()
                    + "). Restore them as well?"));
            answer.put("next", "Tell the user these numbers and ask whether to restore what is archived under it as well. Call again "
                    + "with include_below: true if they want that, or false for only this item.");
            return answer;
        }
        RestoreResultResponse result = support.records().archives().restoreRecord(group, id, Boolean.TRUE.equals(includeBelow));
        ConnectorChange change = support.recordChange("restore_item", found.kind().name(), id, support.records().code(found.record()),
                "restored", new McpRecordMerge.Diff(Map.of(ConnectorUndoService.RESTORED_RECORDS,
                        support.merge().tree(result.records())), Map.of()), null);
        answer.put("restored", support.summary(found.kind(), support.records().get(found.kind(), id)));
        answer.put("came_back", result.restored());
        if (result.stillArchived().total() > 0) {
            answer.put("still_archived", result.stillArchived());
            answer.put("note", "These were archived together with it. Restoring the item they belong to brings them back.");
        }
        answer.put("undo", "undo_change " + change.getId());
        return answer;
    }

    /** V73 (FR-73-10): archive or restore a catalogue record, for kinds the app can archive. */
    private Object archiveRecord(JsonNode args, boolean archive) {
        McpCatalogKind kind = catalog.kind(Objects.requireNonNull(optionalText(args, "record_kind")));
        catalog.requireAccess(kind, true);
        if (!kind.canArchive()) {
            throw new McpToolException("A " + kind.label() + " is not archived. See its actions in describe_kinds.");
        }
        String ref = optionalText(args, "item");
        Long id = catalog.recordId(kind, ref != null ? ref : String.valueOf(requiredLong(args, "id")));
        Object record = catalog.get(kind, id);
        boolean archived = support.merge().value(record, "archived").asBoolean(false);
        if (archive == archived) {
            throw new McpToolException(archive ? "It is already archived." : "It is not archived.");
        }
        if (archive) {
            Instant hourAgo = support.clock().instant().minus(Duration.ofHours(1));
            if (changes.countByUserIdAndActionAndChangedAtAfter(lookup.userId(), "archived", hourAgo) >= MAX_ARCHIVES_PER_HOUR) {
                throw new McpToolException("At most " + MAX_ARCHIVES_PER_HOUR + " archives an hour through Claude. Try again later, "
                        + "or archive in the app.");
            }
            Objects.requireNonNull(kind.archive()).accept(id);
        } else {
            Objects.requireNonNull(kind.restore()).accept(id);
        }
        String code = McpCatalog.code(support.merge().tree(record), kind, id);
        ConnectorChange change = support.recordChange(archive ? "archive_item" : "restore_item", kind.store(), id, code,
                archive ? "archived" : "restored", null, null);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(archive ? "archived" : "restored", kind.name() + " " + (code != null ? code : nameOr(kind, record, id)));
        answer.put("undo", "undo_change " + change.getId());
        return answer;
    }

    /** A record without a code is named by its title or reference, such as verse Proverbs 21:5. */
    private String nameOr(McpCatalogKind kind, Object record, Long id) {
        String name = McpCoreTools.nameOf(catalog.view(kind, record));
        return name == null || name.isBlank() ? String.valueOf(id) : name;
    }

    private Object undoChange(JsonNode args) {
        ConnectorUndoService.Undone undone = undo.undo(requiredLong(args, "change_id"));
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("undone", undone.changes());
        answer.put("items", undone.items());
        if (!undone.batch().isEmpty()) {
            answer.put("note", "The whole saved timeline was undone.");
        }
        return answer;
    }

    private Object listMyChanges(JsonNode args) {
        Instant now = support.clock().instant();
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ConnectorChange change : changes.findByUserIdAndChangedAtAfterOrderByChangedAtDescIdDesc(lookup.userId(),
                now.minus(ConnectorUndoService.UNDO_WINDOW), PageRequest.of(0, McpArgs.MAX_LIST))) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("change_id", change.getId());
            row.put("when", change.getChangedAt().toString());
            row.put("tool", change.getTool());
            row.put("kind", change.getRecordKind());
            row.put("item", change.getRecordCode() == null ? String.valueOf(change.getRecordId()) : change.getRecordCode());
            row.put("action", change.getAction());
            List<String> fields = new ArrayList<>();
            support.merge().read(change.getAfterValues()).propertyNames().forEach(field -> fields.add(McpSupport.snake(field)));
            if (!fields.isEmpty()) {
                row.put("fields", fields);
            }
            if (change.getBatchId() != null) {
                row.put("batch", change.getBatchId());
            }
            row.put("can_undo", ConnectorUndoService.canUndo(change, now));
            if (change.getUndoneAt() != null) {
                row.put("undone", true);
            }
            rows.add(row);
        }
        return McpArgs.capped("changes", rows);
    }
}
