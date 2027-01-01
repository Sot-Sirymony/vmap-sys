package com.visionmapping.service.connector.mcp;

import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Consumer;
import java.util.function.Predicate;
import java.util.function.UnaryOperator;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

/**
 * V90 (FR-90-01, FR-90-02): what a batch needs of the plan tools. It takes a
 * tool call apart into rows of one change each, says what each row does, and
 * saves one row through the same tool Claude would call, so every rule and
 * ownership check of the app applies.
 */
@Component
@RequiredArgsConstructor
public class McpBatchOps {

    /** A row in the words of preview_plan_changes: {item, …} or {add_goal_to, title, …}. */
    public static final String PLAN_ROW = "plan_row";
    public static final String START = "start_plan_batch";
    public static final String PREVIEW = "preview_plan_changes";
    public static final String APPLY = "apply_plan_changes";
    public static final String GET = "get_plan_batch";
    public static final String RETRY = "retry_plan_batch";
    public static final String CANCEL = "cancel_plan_batch";
    /** Tools that start or follow batches; they never go into one. */
    public static final Set<String> BATCH_TOOLS = Set.of(START, GET, RETRY, CANCEL, APPLY);
    /** The name in the change history of a row that has no tool of its own. */
    static final String ROW_TOOL = "plan_batch";
    static final String NEW = "new:";
    static final Pattern NEW_REF = Pattern.compile("(?i)new:(.{1,80})");
    static final String REQUEST_ID = "request_id";
    private static final String SHIFT = "shift_dates";
    private static final String STEPS = "steps";
    private static final String TITLE = "title";
    private static final String FIELDS = "fields";

    /** Changes whose stored values are not fields of the record, so they are neither shown nor compared. */
    private static final Set<String> NOT_FIELDS = Set.of("reordered", "archived", "restored");

    public enum Action { ADD, EDIT, MOVE, SHIFT, ARCHIVE, RESTORE, OTHER }

    /** One change: its short name for later rows, the tool and what goes in. */
    public record Row(@Nullable String ref, String tool, JsonNode input) {
    }

    /** What a row does. parent and target are codes, ids or new:&lt;ref&gt; as given; kind is a McpKind or catalogue kind. */
    public record Shape(Action action, String kind, @Nullable String title, @Nullable String target, @Nullable String parent) {

        /** FR-90-15: a move, a date shift, an archive or anything not known runs alone. */
        public boolean exclusive() {
            return action != Action.ADD && action != Action.EDIT;
        }
    }

    /** FR-90-10: the values the changed fields of one record had when the person approved. */
    public record Base(String kind, Long id, JsonNode values) {
    }

    /** One field a row sets, with its value before and after. */
    public record Value(String name, @Nullable String before, @Nullable String after) {
    }

    /** What saving a row did; added holds kind:id of each new record. matched is true when the item was already in the plan and nothing was added. */
    public record Saved(boolean matched, @Nullable String code, @Nullable Long id, @Nullable String path, @Nullable Long changeId,
                        List<Value> values, List<Base> bases, List<String> touched, @Nullable String note, List<String> added) {
        public Saved {
            values = Copies.list(values);
            bases = Copies.list(bases);
            touched = Copies.list(touched);
            added = Copies.list(added);
        }
    }

    /** tool, the kind it adds, and the arguments that can name the parent. */
    private record Adds(McpKind kind, List<String> parents) {
        private Adds {
            parents = Copies.list(parents);
        }
    }

    private static final Map<String, Adds> ADDS = Map.ofEntries(
            Map.entry("add_vision_area", new Adds(McpKind.AREA, List.of())),
            Map.entry("add_dream", new Adds(McpKind.DREAM, List.of("vision_area"))),
            Map.entry("add_goal", new Adds(McpKind.GOAL, List.of("dream"))),
            Map.entry("add_step", new Adds(McpKind.STEP, List.of("goal"))),
            Map.entry("add_task", new Adds(McpKind.TASK, List.of("step"))),
            Map.entry("add_obstacle", new Adds(McpKind.OBSTACLE, List.of("step", "task", "dream"))),
            Map.entry("add_helper", new Adds(McpKind.HELPER, List.of("obstacle_id"))),
            Map.entry("add_partner", new Adds(McpKind.PARTNER, List.of())),
            Map.entry("draft_message", new Adds(McpKind.MESSAGE, List.of("partner"))),
            Map.entry("add_review", new Adds(McpKind.REVIEW, List.of("dream", "vision_area"))),
            Map.entry("add_progress_note", new Adds(McpKind.PROGRESS, List.of("task"))));

    /** tool, and the argument that names the item it changes, with its kind when the item has no code. */
    private static final Map<String, Map.Entry<String, McpKind>> EDITS = Map.ofEntries(
            Map.entry("update_vision_area", Map.entry("area", McpKind.AREA)), Map.entry("update_dream", Map.entry("dream", McpKind.DREAM)),
            Map.entry("update_goal", Map.entry("goal", McpKind.GOAL)), Map.entry("update_step", Map.entry("step", McpKind.STEP)),
            Map.entry("update_step_status", Map.entry("step", McpKind.STEP)), Map.entry("update_task", Map.entry("task", McpKind.TASK)),
            Map.entry("set_progress", Map.entry("item", McpKind.TASK)),
            Map.entry("update_obstacle", Map.entry("obstacle_id", McpKind.OBSTACLE)),
            Map.entry("link_helper", Map.entry("obstacle_id", McpKind.OBSTACLE)),
            Map.entry("update_helper", Map.entry("helper", McpKind.HELPER)),
            Map.entry("update_partner", Map.entry("partner", McpKind.PARTNER)),
            Map.entry("update_message", Map.entry("message_id", McpKind.MESSAGE)),
            Map.entry("mark_message_sent", Map.entry("message_id", McpKind.MESSAGE)),
            Map.entry("update_review", Map.entry("review_id", McpKind.REVIEW)));

    private static final Map<String, Action> OTHERS = Map.of("move_item", Action.MOVE, "reorder", Action.MOVE, SHIFT, Action.SHIFT,
            "archive_item", Action.ARCHIVE, "restore_item", Action.RESTORE);

    private final McpSupport support;
    private final McpPlanOps ops;
    private final McpCatalog catalog;
    private final McpTimelineTools timeline;
    private final EntityLookup lookup;
    private final ObjectProvider<McpToolService> tools;

    // ------------------------------------------------------------------- taking calls apart

    /** The rows of one tool call: a preview gives each of its rows, and add_step one row for each step. */
    public List<Row> expand(String tool, JsonNode input, @Nullable String ref) {
        if (PREVIEW.equals(tool) || START.equals(tool)) {
            List<Row> rows = new ArrayList<>();
            input.path("changes").forEach(change -> rows.addAll(row(change)));
            if (rows.isEmpty()) {
                throw new McpToolException("Give at least one change.");
            }
            return rows;
        }
        if (BATCH_TOOLS.contains(tool)) {
            throw new McpToolException("This tool cannot be a row of a batch.");
        }
        ObjectNode copy = input.isObject() ? ((ObjectNode) input).deepCopy() : JsonNodeFactory.instance.objectNode();
        copy.remove(REQUEST_ID);
        String own = ref == null ? text(copy.remove("ref")) : ref;
        JsonNode steps = copy.path(STEPS);
        if ("add_step".equals(tool) && steps.isArray() && !steps.isEmpty()) {
            List<Row> rows = new ArrayList<>();
            int number = 0;
            for (JsonNode step : steps) {
                number++;
                ObjectNode one = copy.deepCopy();
                JsonNode single = step.deepCopy();
                String stepRef = single instanceof ObjectNode object ? text(object.remove("ref")) : null;
                one.putArray(STEPS).add(single);
                String numbered = number == 1 ? own : own + "." + number;
                rows.add(new Row(stepRef != null ? stepRef : own == null ? null : numbered, tool, one));
            }
            return rows;
        }
        return List.of(new Row(own, tool, copy));
    }

    private List<Row> row(JsonNode change) {
        if (!change.isObject()) {
            throw new McpToolException("Each change must be an object.");
        }
        String ref = text(change.get("ref"));
        String tool = text(change.get("tool"));
        if (tool != null) {
            return expand(tool, change.path("input"), ref);
        }
        ObjectNode copy = ((ObjectNode) change).deepCopy();
        copy.remove("ref");
        return List.of(new Row(ref, PLAN_ROW, copy));
    }

    /** The refs of new items a row names, anywhere in its input. */
    public static Set<String> refs(JsonNode input) {
        Set<String> found = new LinkedHashSet<>();
        replace(input, ref -> {
            found.add(ref);
            return NEW + ref;
        });
        return found;
    }

    /** The input with every new:&lt;ref&gt; replaced. */
    public static JsonNode replace(JsonNode node, UnaryOperator<String> with) {
        if (node instanceof ObjectNode object) {
            ObjectNode copy = JsonNodeFactory.instance.objectNode();
            object.properties().forEach(entry -> copy.set(entry.getKey(), replace(entry.getValue(), with)));
            return copy;
        }
        if (node instanceof ArrayNode array) {
            ArrayNode copy = JsonNodeFactory.instance.arrayNode();
            array.forEach(each -> copy.add(replace(each, with)));
            return copy;
        }
        if (node.isString()) {
            var match = NEW_REF.matcher(node.asString("").strip());
            if (match.matches()) {
                return JsonNodeFactory.instance.stringNode(with.apply(match.group(1).strip()));
            }
        }
        return node;
    }

    // ------------------------------------------------------------------- saying what a row does

    public Shape shape(Row row) {
        JsonNode input = row.input();
        if (PLAN_ROW.equals(row.tool())) {
            return planShape(input);
        }
        Adds adds = ADDS.get(row.tool());
        if (adds != null) {
            JsonNode words = adds.kind() == McpKind.STEP && input.path(STEPS).path(0).isObject() ? input.path(STEPS).path(0) : input;
            String parent = adds.parents().stream().map(key -> text(input.get(key))).filter(Objects::nonNull).findFirst().orElse(null);
            return new Shape(Action.ADD, adds.kind().name(), title(words), null, parent);
        }
        if ("add_record".equals(row.tool())) {
            return recordShape(Action.ADD, input);
        }
        if ("update_record".equals(row.tool())) {
            return recordShape(Action.EDIT, input);
        }
        Map.Entry<String, McpKind> edit = EDITS.get(row.tool());
        String target = edit != null ? text(input.get(edit.getKey()))
                : Objects.requireNonNullElse(text(input.get("item")), Objects.requireNonNullElse(text(input.get("parent")), ""));
        McpKind kind = target == null ? null : McpKind.ofCode(target);
        if (edit != null) {
            return new Shape(Action.EDIT, (kind == null ? edit.getValue() : kind).name(), null, target, null);
        }
        Action action = OTHERS.getOrDefault(row.tool(), Action.OTHER);
        String named = text(input.get("record_kind"));
        if (named == null) {
            named = text(input.get("kind"));
        }
        if (target == null || target.isEmpty()) {
            target = text(input.get("id"));
        }
        return new Shape(action, kind != null ? kind.name() : named == null ? "" : cut(named.toUpperCase(Locale.ROOT), 30), null, target, null);
    }

    private static Shape planShape(JsonNode input) {
        if (input.has("add_record")) {
            return recordShape(Action.ADD, input.path("add_record"));
        }
        for (String key : McpTimelineTools.ADD_KEYS) {
            String parent = text(input.get(key));
            if (parent != null) {
                return new Shape(Action.ADD, key.substring(4, key.indexOf("_to")).toUpperCase(Locale.ROOT), title(input), null, parent);
            }
        }
        String target = text(input.get("item"));
        McpKind kind = target == null ? null : McpKind.ofCode(target);
        return new Shape(Action.EDIT, kind == null ? "" : kind.name(), null, target, null);
    }

    private static Shape recordShape(Action action, JsonNode input) {
        String kind = Objects.requireNonNullElse(text(input.get("kind")), "");
        String target = action == Action.ADD ? null : text(input.get("id"));
        return new Shape(action, cut(kind.toLowerCase(Locale.ROOT), 30), title(input.path(FIELDS)), target, text(input.get("parent")));
    }

    /** The scope a row needs; the other scope of a tool that also serves private reflections is allowed too. */
    public boolean allowed(Row row, Predicate<String> hasScope) {
        McpTool tool = tool(row);
        return tool.allowedBy(hasScope);
    }

    public String scope(Row row) {
        return tool(row).scope();
    }

    /** The tool a row runs, refusing one that is not a change. */
    private McpTool tool(Row row) {
        McpTool tool = tools.getObject().find(PLAN_ROW.equals(row.tool()) ? PREVIEW : row.tool());
        if (tool == null || !tool.write() || BATCH_TOOLS.contains(row.tool())) {
            throw new McpToolException("\"" + row.tool() + "\" is not a tool that changes the plan.");
        }
        return tool;
    }

    /** A record's title now, such as for the row of an edit. */
    @Nullable
    public String titleOf(String kind, String ref) {
        try {
            JsonNode record;
            McpKind plan = McpKind.ofCode(ref);
            if (plan != null) {
                record = support.merge().tree(support.records().find(plan, ref));
            } else if (isPlanKind(kind)) {
                record = support.merge().tree(support.records().find(McpKind.valueOf(kind), ref));
            } else {
                McpCatalogKind named = catalog.kind(kind);
                record = support.merge().tree(catalog.get(named, catalog.recordId(named, ref)));
            }
            return title(record);
        } catch (RuntimeException notFound) {
            return null;
        }
    }

    /** FR-90-15: the dream a plan item belongs to, whose items are saved one after another; null outside the tree. */
    @Nullable
    public String dreamOf(String ref) {
        McpKind kind = McpKind.ofCode(ref);
        try {
            if (kind == McpKind.AREA) {
                return null;
            }
            Object record = kind == null ? null : support.records().find(kind, ref);
            while (record != null && kind != McpKind.DREAM) {
                McpKind parent = McpPlanOps.parentKind(kind);
                if (parent == null) {
                    return null;
                }
                record = support.records().get(parent, support.merge().value(record, McpPlanOps.parentField(kind)).asLong(0));
                kind = parent;
            }
            return record == null ? null : support.records().code(record);
        } catch (RuntimeException notFound) {
            return null;
        }
    }

    // ------------------------------------------------------------------- saving

    /**
     * Saves one row as the signed-in person, in the caller's transaction.
     * ownBatch tells the codes this batch added: a new item with the same title
     * as one of those is a second item the person asked for, not a match.
     */
    public Saved save(Row row, Predicate<String> ownBatch, @Nullable String batchKey, @Nullable String requestId) {
        List<ConnectorChange> made = new ArrayList<>();
        // V147 (FR-147-02): only this row is refused, and the others are saved.
        if (PLAN_ROW.equals(row.tool())) {
            McpInputCheck.checkFields(McpTimelineTools.rowKeys().keySet(), row.input(), "a row");
        } else {
            McpInputCheck.check(tool(row), row.input());
        }
        return BatchCallContext.run(new BatchCallContext.Call(batchKey, requestId, made::add), () -> {
            if (PLAN_ROW.equals(row.tool())) {
                McpRecords.Found match = timeline.saveRow(row.input(), rowTool(batchKey), ownBatch);
                return match != null ? matched(match) : saved(row, made, null);
            }
            if (SHIFT.equals(row.tool())) {
                timeline.saveShift(row.input(), rowTool(batchKey));
                return saved(row, made, null);
            }
            McpRecords.Found match = match(row, ownBatch);
            if (match != null) {
                return matched(match);
            }
            ObjectNode input = ((ObjectNode) row.input()).deepCopy();
            if ("archive_item".equals(row.tool())) {
                // The table says what goes with it, and the person approved the table (FR-90-09).
                input.put("confirmed", true);
            }
            JsonNode answer = support.merge().tree(tool(row).handler().apply(input));
            if (made.isEmpty() && (answer.path("saved").isBoolean() && !answer.path("saved").asBoolean(true)
                    || answer.path("archived").isBoolean() && !answer.path("archived").asBoolean(true)
                    || answer.path("restored").isBoolean() && !answer.path("restored").asBoolean(true))) {
                throw new McpToolException(questions(answer));
            }
            return saved(row, made, answer.get("went_with_it"));
        });
    }

    /** A saved preview keeps the name it always had in the change history. */
    private static String rowTool(@Nullable String batchKey) {
        return batchKey != null && batchKey.startsWith("pv_") ? APPLY : ROW_TOOL;
    }

    /** What an earlier try of the same request already saved, or null (FR-90-17). */
    @Nullable
    public Saved earlier(Row row, List<ConnectorChange> made) {
        return made.isEmpty() ? null : saved(row, made, null);
    }

    /** FR-90-10: the names of the fields that no longer hold the value they had at approval. */
    public List<String> changedSince(List<Base> bases) {
        List<String> changed = new ArrayList<>();
        for (Base base : bases) {
            McpCatalogKind kind = catalog.byStore(base.kind());
            Object now = kind == null ? support.records().get(McpKind.valueOf(base.kind()), base.id())
                    : catalog.requestShape(kind, catalog.get(kind, base.id()));
            base.values().properties().forEach(entry -> {
                if (!McpRecordMerge.sameField(entry.getKey(), support.merge().value(now, entry.getKey()), entry.getValue())) {
                    changed.add(McpSupport.snake(entry.getKey()));
                }
            });
        }
        return changed;
    }

    public List<String> dateWarnings(Set<String> codes) {
        return timeline.dateWarnings(codes);
    }

    /** Nothing read in a dry run or a failed try stays cached. */
    public void forget() {
        support.evictCaches();
    }

    @Nullable
    public Long callerGrant() {
        return support.grantId();
    }

    public Long callerId() {
        return lookup.userId();
    }

    public String link(@Nullable String path) {
        return path == null ? support.frontendUrl() : support.frontendUrl() + path;
    }

    public String undoHint(Long changeId) {
        return "To undo the whole batch within 7 days, call undo_change with change_id " + changeId + ".";
    }

    /** FR-90-03: the item with the same title already under the same parent. */
    private McpRecords.@Nullable Found match(Row row, Predicate<String> ownBatch) {
        Adds adds = ADDS.get(row.tool());
        if (adds == null || adds.kind() == McpKind.OBSTACLE || (McpPlanOps.parentKind(adds.kind()) == null && adds.kind() != McpKind.AREA)) {
            return null;
        }
        Shape shape = shape(row);
        List<?> siblings;
        if (adds.kind() == McpKind.AREA) {
            siblings = support.records().list(McpKind.AREA);
        } else if (shape.parent() == null) {
            return null;
        } else {
            McpKind parentKind = Objects.requireNonNull(McpPlanOps.parentKind(adds.kind()));
            siblings = ops.children(parentKind, support.records().id(support.records().find(parentKind, shape.parent())));
        }
        return siblings.stream()
                .filter(each -> shape.title() != null && shape.title().equalsIgnoreCase(title(support.merge().tree(each))))
                .filter(each -> !ownBatch.test(Objects.requireNonNullElse(support.records().code(each), "")))
                .findFirst().map(each -> new McpRecords.Found(adds.kind(), each)).orElse(null);
    }

    private Saved matched(McpRecords.Found match) {
        Long id = support.records().id(match.record());
        return new Saved(true, support.records().code(match.record()), id, match.kind().path(id), null, List.of(), List.of(), List.of(), null, List.of());
    }

    private Saved saved(Row row, List<ConnectorChange> made, @Nullable JsonNode impact) {
        String kind = shape(row).kind();
        ConnectorChange main = made.stream().filter(change -> change.getRecordKind().equals(kind)).findFirst()
                .orElse(made.isEmpty() ? null : made.get(0));
        List<Value> values = new ArrayList<>();
        List<Base> bases = new ArrayList<>();
        Set<String> touched = new LinkedHashSet<>();
        Set<String> added = new LinkedHashSet<>();
        for (ConnectorChange change : made) {
            if ("added".equals(change.getAction())) {
                added.add(change.getRecordKind() + ":" + change.getRecordId());
            }
            if (change.getRecordCode() != null) {
                touched.add(change.getRecordCode());
            }
            if (change.getBeforeValues() == null || NOT_FIELDS.contains(change.getAction())) {
                continue;
            }
            JsonNode before = support.merge().read(change.getBeforeValues());
            // V115: the place is no field of the record, so "changed since" cannot compare it.
            if (before instanceof tools.jackson.databind.node.ObjectNode fields) {
                fields.remove(McpPlanOps.PLACE);
                fields.remove(McpPlanOps.RELEASED_TASK);
            }
            JsonNode after = support.merge().read(change.getAfterValues());
            if (!added.contains(change.getRecordKind() + ":" + change.getRecordId())) {
                bases.add(new Base(change.getRecordKind(), change.getRecordId(), before));
            }
            if (values.size() < McpArgs.MAX_LIST) {
                String prefix = made.size() > 1 && change != main && change.getRecordCode() != null ? change.getRecordCode() + " " : "";
                after.properties().forEach(entry -> values.add(new Value(prefix + McpSupport.snake(entry.getKey()).replace('_', ' '),
                        show(before.get(entry.getKey())), show(entry.getValue()))));
            }
        }
        if (main == null) {
            return new Saved(false, null, null, null, null, List.of(), List.of(), List.of(), null, List.of());
        }
        boolean plan = isPlanKind(main.getRecordKind());
        String path = plan ? McpKind.valueOf(main.getRecordKind()).path(main.getRecordId()) : null;
        return new Saved(false, main.getRecordCode(), main.getRecordId(), path, main.getId(), values, bases, List.copyOf(touched),
                impact(impact), List.copyOf(added));
    }

    /** What goes with an archived item, such as "3 goals, 5 steps". */
    @Nullable
    private static String impact(@Nullable JsonNode impact) {
        if (impact == null) {
            return null;
        }
        List<String> parts = new ArrayList<>();
        for (String field : List.of("dreams", "goals", "steps", "tasks")) {
            long count = impact.path(field).asLong(0);
            if (count > 0) {
                parts.add(count + " " + (count == 1 ? field.substring(0, field.length() - 1) : field));
            }
        }
        return parts.isEmpty() ? null : String.join(", ", parts);
    }

    /** FR-90-07: what a new item gets, for the table: every argument but the title and the parent. */
    public static List<Value> given(Row row, Shape shape) {
        JsonNode input = row.input();
        Map<String, JsonNode> words = new LinkedHashMap<>();
        Consumer<JsonNode> take = node -> node.properties().forEach(entry -> words.put(entry.getKey(), entry.getValue()));
        if (input.path("add_record").isObject()) {
            take.accept(input.path("add_record").path(FIELDS));
        } else if (input.path(FIELDS).isObject()) {
            take.accept(input.path(FIELDS));
        } else if (input.path(STEPS).path(0).isObject()) {
            take.accept(input.path(STEPS).path(0));
        } else {
            take.accept(input);
        }
        return words.entrySet().stream()
                .filter(entry -> !McpTimelineTools.ADD_KEYS.contains(entry.getKey()))
                .filter(entry -> show(entry.getValue()) != null && !Objects.equals(show(entry.getValue()), shape.title())
                        && !Objects.equals(show(entry.getValue()), shape.parent()))
                .map(entry -> new Value(entry.getKey().replace('_', ' '), null, show(entry.getValue()))).toList();
    }

    static boolean isPlanKind(String kind) {
        for (McpKind each : McpKind.values()) {
            if (each.name().equals(kind)) {
                return true;
            }
        }
        return false;
    }

    private static String questions(JsonNode answer) {
        List<String> questions = new ArrayList<>();
        answer.path("ask_the_user").forEach(question -> questions.add(question.asString("")));
        return questions.isEmpty() ? "More details are needed first." : "More details are needed first: " + String.join(" ", questions);
    }

    @Nullable
    private static String title(JsonNode node) {
        for (String key : List.of(TITLE, "name", "subject", "text", "note", "summary")) {
            String value = text(node.get(key));
            if (value != null) {
                return cut(value, 300);
            }
        }
        return null;
    }

    @Nullable
    static String show(@Nullable JsonNode value) {
        if (value == null || value.isNull() || value.isMissingNode()) {
            return null;
        }
        String text = value.isValueNode() ? value.asString("") : value.toString();
        return text.isBlank() ? null : cut(text, 300);
    }

    @Nullable
    private static String text(@Nullable JsonNode value) {
        return value == null || !value.isValueNode() ? null : show(value);
    }

    private static String cut(String text, int max) {
        return text.length() <= max ? text : text.substring(0, max - 1) + "…";
    }
}
