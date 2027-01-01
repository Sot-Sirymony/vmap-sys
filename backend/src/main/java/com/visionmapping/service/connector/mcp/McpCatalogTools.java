package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.read;
import static com.visionmapping.service.connector.mcp.McpTool.writeOrReflections;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.NullNode;

/**
 * V73 (FR-73-02 to 06, D-73-01): five tools that serve every kind in the
 * catalogue, so the tool list stays short while the connector reaches every
 * part of the app on the person's own plan.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogTools implements McpToolProvider {

    static final String USE_PLAN_TOOLS = "For vision areas, dreams, goals, steps, tasks, obstacles, helpers, partners, messages "
            + "and reviews, use their own tools (update_dream, update_task, …) to change them.";

    private final McpCatalog catalog;
    private final McpSupport support;

    @Override
    public int order() {
        return 50;
    }

    @Override
    public List<McpTool> tools() {
        Map<String, Object> kind = Map.of("kind", prop("string", "The kind, from describe_kinds, such as milestone or habit."));
        Map<String, Object> listFields = new LinkedHashMap<>(kind);
        listFields.put("parent", prop("string", "Optional: the parent's code or id, such as D-003 for a dream's milestones."));
        listFields.put("filter", prop("string", "Optional: one of the kind's filters from describe_kinds, such as open or follow_up for obstacle."));
        listFields.put("include_archived", prop("boolean", "Also list archived records."));
        Map<String, Object> getFields = new LinkedHashMap<>(kind);
        getFields.put("id", prop("string", "The record's id; a parent's code for one-per-parent kinds; a date for daily kinds."));
        getFields.put("view", prop("string", "Optional: one of the kind's views from describe_kinds, such as activity."));
        Map<String, Object> addFields = new LinkedHashMap<>(kind);
        addFields.put("parent", prop("string", "The parent's code or id, when the kind has one."));
        addFields.put("fields", prop("object", "Field names and values, from describe_kinds."));
        Map<String, Object> updateFields = new LinkedHashMap<>(kind);
        updateFields.put("id", prop("string", "The record's id, as for get_record."));
        updateFields.put("fields", prop("object", "Only the fields to change."));
        Map<String, Object> actionFields = new LinkedHashMap<>(kind);
        actionFields.put("action", prop("string", "The action, from describe_kinds."));
        actionFields.put("id", prop("string", "The record's id, for actions on one record."));
        actionFields.put("inputs", prop("object", "The action's inputs, from describe_kinds."));
        return List.of(
                read("describe_kinds", "Kinds of records",
                        "Lists every other kind of record in Vision Mapping that Claude can use (milestones, habits, checklists, "
                                + "follow-ups, inner blockers, Streamline reviews, saved reports, journals and more), each with "
                                + "what Claude can do and its action names. Call it again with kind to get that kind's fields "
                                + "(type, allowed values, required), views and action inputs before add_record, update_record or "
                                + "run_action. " + USE_PLAN_TOOLS,
                        schema(Map.of("kind", prop("string", "Optional: one kind, to get its fields, views and action inputs.")),
                                List.of()),
                        this::describe),
                read("list_records", "List records of a kind",
                        "Lists the user's records of one kind from describe_kinds, up to 50.",
                        schema(listFields, List.of("kind")),
                        this::list),
                read("get_record", "Read one record",
                        "Reads one record of a kind from describe_kinds, or one of its views.",
                        schema(getFields, List.of("kind")),
                        this::get),
                writeOrReflections("add_record", "Add a record",
                        "Adds a record of a kind from describe_kinds, with the app's rules. Ask the user before calling. "
                                + USE_PLAN_TOOLS,
                        schema(addFields, List.of("kind")),
                        this::add),
                writeOrReflections("update_record", "Change a record",
                        "Changes only the fields sent on a record of a kind from describe_kinds; answers the values before and "
                                + "after. Ask the user before calling. " + USE_PLAN_TOOLS,
                        schema(updateFields, List.of("kind", "fields")),
                        this::update),
                writeOrReflections("run_action", "Run an action",
                        "Runs one of a kind's actions from describe_kinds, such as snooze, check, complete_stage or finalize. "
                                + "Actions are not undone by undo_change: say so to the user first. Ask the user before calling.",
                        schema(actionFields, List.of("kind", "action")),
                        this::runAction));
    }

    // ---------------------------------------------------------------- handlers

    private Object describe(JsonNode args) {
        String only = optionalText(args, "kind");
        List<McpCatalogKind> kinds = only == null ? catalog.all() : List.of(catalog.kind(only));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (McpCatalogKind kind : kinds) {
            if (catalog.visible(kind)) {
                // NFR-73-02: the list of all kinds stays short; one kind answers with its fields and actions.
                rows.add(only == null ? summary(kind) : describe(kind));
            }
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("kinds", rows);
        if (!catalog.hasScope(com.visionmapping.service.connector.ConnectorScopes.REFLECTIONS)) {
            answer.put("not_shown", "Private reflections (journals, gratitude, Daily Log reflections, growth logs) need the "
                    + "user's permission: they connect again and tick \"Read and write my private reflections\".");
        }
        answer.put("plan_kinds", USE_PLAN_TOOLS);
        if (only == null) {
            answer.put("note", "Where actions is a number, ask again with the kind.");
        }
        return answer;
    }

    static final int BRIEF = 36;
    static final int LISTED_ACTIONS = 2;
    private static final List<String> PLAN_KIND_NAMES = List.of("vision_area", "dream", "goal", "step", "task", "obstacle", "helper",
            "partner", "message", "review");

    /** One line per kind for the full list: what it is, its parent, what Claude can do and its action names. */
    private static Map<String, Object> summary(McpCatalogKind kind) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("kind", kind.name());
        // V147: the plan's own kinds need no words here; plan_kinds says how they change.
        if (!PLAN_KIND_NAMES.contains(kind.name())) {
            row.put("what", brief(kind.description()));
        }
        if (kind.parent() != null) {
            row.put("parent", kind.parent().label());
        }
        row.put("can", can(kind));
        if (!kind.actions().isEmpty()) {
            // V147: a kind with more than two actions gives their number here, so the whole list stays under 8 KB; the kind alone names them.
            row.put("actions", kind.actions().size() <= LISTED_ACTIONS ? List.copyOf(kind.actions().keySet())
                    : kind.actions().size());
        }
        if (kind.reflection()) {
            row.put("private", true);
        }
        return row;
    }

    /**
     * V74 (NFR-74-01): the full list keeps to the first sentence of each kind's
     * description, so all kinds still answer in under 8 KB; describe_kinds with
     * a kind gives the whole text.
     */
    static String brief(String description) {
        int end = description.indexOf(". ");
        String first = end < 0 ? description : description.substring(0, end + 1);
        return first.length() <= BRIEF ? first : first.substring(0, BRIEF - 1).stripTrailing() + "…";
    }

    private static String can(McpCatalogKind kind) {
        StringBuilder can = new StringBuilder("list, get");
        if (kind.canAdd()) {
            can.append(", add");
        }
        if (kind.canUpdate()) {
            can.append(", update");
        }
        if (kind.canArchive()) {
            can.append(", archive");
        }
        if (kind.bulk()) {
            can.append(", preview");
        }
        return can.toString();
    }

    private Map<String, Object> describe(McpCatalogKind kind) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("kind", kind.name());
        row.put("what", kind.description());
        if (kind.parent() != null) {
            row.put("parent", kind.parent().label());
        }
        if (kind.planParent()) {
            row.put("parent", "for list_records: the code of a dream, goal, step or task");
        }
        if (!kind.filters().isEmpty()) {
            row.put("filters", kind.filters());
        }
        row.put("id", switch (kind.key()) {
            case DATE -> "a date, YYYY-MM-DD";
            case PARENT -> "the " + java.util.Objects.requireNonNull(kind.parent()).label() + "'s code";
            case SINGLE -> "none: one for the user";
            default -> "the record's id";
        });
        Map<String, String> fields = catalog.settable(kind);
        if (!fields.isEmpty() && (kind.canAdd() || kind.canUpdate())) {
            row.put("fields", fields);
        }
        List<String> can = new ArrayList<>(List.of("list", "get"));
        if (kind.canAdd()) {
            can.add("add");
        }
        if (kind.canUpdate()) {
            can.add("update");
        }
        if (kind.canArchive()) {
            can.add("archive and restore (archive_item, restore_item with kind and id)");
        }
        if (kind.bulk()) {
            can.add("many at once in preview_plan_changes, as add_record rows (V74)");
        }
        row.put("can", can);
        if (!kind.views().isEmpty()) {
            row.put("views", List.copyOf(kind.views().keySet()));
        }
        if (!kind.actions().isEmpty()) {
            Map<String, Object> actions = new LinkedHashMap<>();
            kind.actions().values().forEach(action -> {
                Map<String, Object> about = new LinkedHashMap<>();
                about.put("what", action.description());
                if (!action.inputs().isEmpty()) {
                    about.put("inputs", action.inputs());
                }
                about.put("needs_id", action.onRecord());
                about.put("undo", action.undoNote());
                actions.put(action.name(), about);
            });
            row.put("actions", actions);
        }
        if (kind.reflection()) {
            row.put("private", "A private reflection: its text is sent to Anthropic when Claude reads it.");
        }
        return row;
    }

    private Object list(JsonNode args) {
        McpCatalogKind kind = catalog.kind(requiredText(args, "kind"));
        catalog.requireAccess(kind, false);
        String parent = optionalText(args, "parent");
        Long parentId = kind.planParent() ? null : catalog.parentId(kind, parent);
        boolean archived = args.path("include_archived").asBoolean(false);
        List<?> records = kind.list().apply(new McpCatalogKind.Query(parentId, archived, parent, filter(kind, args)));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Object record : records) {
            Map<String, Object> view = catalog.view(kind, record);
            if (archived || !Boolean.TRUE.equals(asBoolean(view.get("archived")))) {
                rows.add(view);
            }
        }
        return McpArgs.capped("records", rows);
    }

    /** V151 (FR-151-02): one of the kind's filters, or a refusal that lists them. */
    @Nullable
    private static String filter(McpCatalogKind kind, JsonNode args) {
        String given = optionalText(args, "filter");
        if (given == null) {
            return null;
        }
        String filter = given.toLowerCase(java.util.Locale.ROOT).replace(' ', '_');
        if (!kind.filters().contains(filter)) {
            throw new McpToolException("A " + kind.label() + " has no filter \"" + given + "\". Filters: "
                    + (kind.filters().isEmpty() ? "none" : String.join(", ", kind.filters())) + ".");
        }
        return filter;
    }

    private static Boolean asBoolean(Object value) {
        return value instanceof JsonNode node ? node.asBoolean(false) : Boolean.valueOf(String.valueOf(value));
    }

    private Object get(JsonNode args) {
        McpCatalogKind kind = catalog.kind(requiredText(args, "kind"));
        catalog.requireAccess(kind, false);
        Long id = catalog.recordId(kind, optionalText(args, "id"));
        String view = optionalText(args, "view");
        if (view != null) {
            Function<Long, Object> reader = kind.views().get(view);
            if (reader == null) {
                throw new McpToolException("A " + kind.label() + " has no view \"" + view + "\". Views: "
                        + (kind.views().isEmpty() ? "none" : String.join(", ", kind.views().keySet())) + ".");
            }
            return Map.of("kind", kind.name(), "view", view, "value", support.merge().tree(reader.apply(id)));
        }
        Object found = McpCatalog.upsertable(kind) ? catalog.find(kind, id) : catalog.get(kind, id);
        if (found == null) {
            return Map.of("kind", kind.name(), "id", McpCatalog.idText(kind, id), "note", "Nothing is saved yet.");
        }
        return catalog.view(kind, found);
    }

    private Object add(JsonNode args) {
        McpCatalogKind kind = catalog.kind(requiredText(args, "kind"));
        catalog.requireAccess(kind, true);
        Long parentId = catalog.parentId(kind, optionalText(args, "parent"));
        Object added = catalog.add("add_record", kind, parentId, args.path("fields"));
        return Map.of("added", catalog.view(kind, added));
    }

    private Object update(JsonNode args) {
        McpCatalogKind kind = catalog.kind(requiredText(args, "kind"));
        catalog.requireAccess(kind, true);
        Long id = catalog.recordId(kind, optionalText(args, "id"));
        McpSupport.Edit edit = catalog.update("update_record", kind, id, args.path("fields"));
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("updated", catalog.view(kind, edit.after()));
        answer.put("changed", edit.diff().after().keySet().stream().map(McpSupport::snake).toList());
        if (edit.diff().isEmpty()) {
            answer.put("note", "Nothing changed: the values were already set.");
        } else if (kind.reflection()) {
            answer.put("undo", "Edits to private reflections are not kept, so this cannot be undone.");
        }
        return answer;
    }

    private Object runAction(JsonNode args) {
        McpCatalogKind kind = catalog.kind(requiredText(args, "kind"));
        catalog.requireAccess(kind, true);
        String name = requiredText(args, "action");
        McpCatalogKind.Action action = kind.actions().get(name);
        if (action == null) {
            throw new McpToolException("A " + kind.label() + " has no action \"" + name + "\". Actions: "
                    + (kind.actions().isEmpty() ? "none" : String.join(", ", kind.actions().keySet())) + ".");
        }
        Long id = action.onRecord() ? catalog.recordId(kind, optionalText(args, "id")) : null;
        JsonNode inputs = args.path("inputs").isObject() ? args.get("inputs") : NullNode.getInstance();
        McpInputCheck.checkFields(action.inputs().keySet(), inputs, "the action " + name);
        for (String required : action.required()) {
            if (!inputs.hasNonNull(required)) {
                throw new McpToolException("The action " + name + " needs " + required + " in inputs.");
            }
        }
        Object result = action.run().apply(id, inputs.isNull() ? support.merge().tree(Map.of()) : inputs);
        support.recordChange("run_action", kind.store(), id == null ? 0L : id, null,
                name.length() <= 20 ? name : name.substring(0, 20), null, null);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("done", name);
        if (result != null) {
            answer.put("result", result instanceof Map<?, ?> || result instanceof List<?> ? result : catalog.view(kind, result));
        }
        answer.put("undo", action.undoNote());
        return answer;
    }
}
