package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.arrayProp;
import static com.visionmapping.service.connector.mcp.McpArgs.capped;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalInt;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.read;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import com.visionmapping.dto.request.DreamRequest;
import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.entity.ConnectorPreview;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.EnergyDemand;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.ConnectorPreviewRepository;
import com.visionmapping.dto.request.DateMoveRequests;
import com.visionmapping.dto.response.DateMoveResponse;
import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.MoveDatesService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.connector.ConnectorSecrets;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

/**
 * V72.1 phase 2 (FR-72.1-13 to 18): plan many items at once. A preview
 * tries every change in a transaction that is always rolled back, so it
 * shows each old value → new value and every rule a change would break,
 * without saving anything. V90 (FR-90-29): apply saves each row on its own, as a batch.
 */
@Component
public class McpTimelineTools implements McpToolProvider {

    /** FR-74-11: up to 200 rows, so a whole outside plan fits in one preview. */
    static final int MAX_CHANGES = 200;
    static final int MAX_OPEN_PREVIEWS = 10;
    static final int MAX_SHIFT_DAYS = 3650;
    static final Duration PREVIEW_LIFETIME = Duration.ofMinutes(30);
    static final String ITEM = "item";
    static final String ADD = "add";
    static final String PARENT = "parent";
    static final String START = "start_date";
    static final String TARGET = "target_date";
    static final String DUE = "due_date";
    static final String ENERGY = "energy";
    static final String ORDER = "order";
    static final String REF = "ref";
    static final String NEW = "new:";
    static final String PARENT_REF = "parent_ref";
    static final String RECORD = "add_record";
    static final String SKIP = "matches";
    static final String RAW = "raw";
    static final String BASE = "base";
    static final List<String> ADD_KEYS = List.of("add_dream_to", "add_goal_to", "add_step_to", "add_task_to");

    private final McpSupport support;
    private final McpPlanOps ops;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final ConnectorPreviewRepository previews;
    private final EntityLookup lookup;
    private final TransactionTemplate dryRun;
    private final McpCatalog catalog;
    private final DreamService dreams;
    private final ObjectProvider<McpBatches> batches;
    private final ObjectProvider<MoveDatesService> moveDates;

    @SuppressWarnings("java:S107")
    public McpTimelineTools(McpSupport support, McpPlanOps ops, GoalService goals, VisionStepService steps,
                            TaskItemService tasks, ConnectorPreviewRepository previews, EntityLookup lookup,
                            PlatformTransactionManager transactionManager, McpCatalog catalog, DreamService dreams,
                            ObjectProvider<McpBatches> batches, ObjectProvider<MoveDatesService> moveDates) {
        this.batches = batches;
        this.moveDates = moveDates;
        this.catalog = catalog;
        this.dreams = dreams;
        this.support = support;
        this.ops = ops;
        this.goals = goals;
        this.steps = steps;
        this.tasks = tasks;
        this.previews = previews;
        this.lookup = lookup;
        this.dryRun = new TransactionTemplate(transactionManager);
        this.dryRun.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Override
    public int order() {
        return 20;
    }

    /** The keys of one row of a preview. */
    static Map<String, Object> rowKeys() {
        return Map.ofEntries(
                Map.entry(ITEM, prop("string", "Code of an item to change: D-, G-, S- or T-.")),
                Map.entry("add_goal_to", prop("string", "Instead of item: a dream code, to add a new goal under it.")),
                Map.entry("add_step_to", prop("string", "Instead of item: a goal code, to add a new step under it.")),
                Map.entry("add_task_to", prop("string", "Instead of item: a step code, to add a new task under it (needs due_date).")),
                Map.entry("add_dream_to", prop("string", "Instead of item: a vision area code (VA-), to add a new dream under it.")),
                Map.entry(REF, prop("string", "A short name for a new item, so later rows can add under it with new:<ref>, such "
                        + "as add_step_to new:g1.")),
                Map.entry(RECORD, prop("object", "Instead of item: a new record of a kind marked bulk in describe_kinds "
                        + "(milestone, habit, verse, …): {kind, parent, fields}.")),
                Map.entry("title", prop("string", "New title, or the title of a new item.")),
                Map.entry(START, prop("string", "Start date, YYYY-MM-DD; \"\" clears it.")),
                Map.entry(TARGET, prop("string", "Target date of a dream, goal or step, YYYY-MM-DD; \"\" clears it.")),
                Map.entry(DUE, prop("string", "Due date of a task, YYYY-MM-DD.")),
                Map.entry("priority", enumProp("New priority.", names(Priority.values()))),
                Map.entry("status", prop("string", "New status: the app's values for that kind of item.")),
                Map.entry(ENERGY, enumProp("Energy demand of a task, counted in the dashboard's Energy budget.",
                        names(EnergyDemand.values()))),
                Map.entry(ORDER, prop("integer", "New place among its siblings, 1 = first.")));
    }

    @Override
    public List<McpTool> tools() {
        Map<String, Object> change = schema(rowKeys(), List.of());
        return List.of(
                write("preview_plan_changes", "Preview many plan changes",
                        "Plans up to 200 changes at once without saving: dates, priorities, statuses, titles, order, task energy, new dreams, goals, "
                                + "steps or tasks, and new records of bulk kinds such as milestones (V74). To bring in a plan from "
                                + "elsewhere, give each new item a ref and add its children under new:<ref>; items whose title already "
                                + "exists under the same parent are matched and skipped. Use it for a timeline or for more than 3 items. "
                                + "It answers a preview_id (valid 30 minutes), a table of old → new values, warnings and refusals. Show "
                                + "the table to the user, and call apply_plan_changes only after they agree.",
                        schema(Map.of("changes", arrayProp("The changes, in order.", MAX_CHANGES, change)), List.of("changes")),
                        this::preview),
                write("apply_plan_changes", "Save a previewed plan",
                        "Saves the changes of one preview. Call it only after the user saw the preview table and agreed. Each change "
                                + "is saved on its own: the answer lists the rows that were not saved and why. Refused if the preview "
                                + "expired or was made by another connection.",
                        schema(Map.of("preview_id", prop("string", "The preview_id from preview_plan_changes.")), List.of("preview_id")),
                        this::apply),
                write("shift_dates", "Shift every date in a branch",
                        "Moves every start, target and due date of a dream, goal or step and everything under it by a number of days, "
                                + "forward or back. It answers a preview like preview_plan_changes; nothing is saved until apply_plan_changes.",
                        schema(Map.of("item", prop("string", "Dream, goal or step code: the branch to move."),
                                "days", prop("integer", "Days to move: positive is later, negative is earlier.")), List.of("item", "days")),
                        this::shiftDates),
                read("list_date_problems", "Date problems",
                        "Items whose start is after their target, children that start before or end after their parent, items with "
                                + "a target but no start, items with no date, and items past their date that are not completed.",
                        schema(Map.of(), List.of()),
                        this::listDateProblems));
    }

    // ------------------------------------------------------------------ preview

    private Object preview(JsonNode args) {
        JsonNode list = args.path("changes");
        if (!list.isArray() || list.isEmpty()) {
            throw new McpToolException("Give at least one change.");
        }
        if (list.size() > MAX_CHANGES) {
            throw new McpToolException("At most " + MAX_CHANGES + " changes in one preview. Split them into parts.");
        }
        List<ObjectNode> planned = new ArrayList<>();
        Map<String, Long> refs = new LinkedHashMap<>();
        for (JsonNode change : list) {
            planned.add(normalize(change, refs));
        }
        return savePreview(planned);
    }

    private Object shiftDates(JsonNode args) {
        return savePreview(plannedShift(args));
    }

    private List<ObjectNode> plannedShift(JsonNode args) {
        McpRecords.Found root = support.records().findByCode(requiredText(args, "item"));
        Integer days = optionalInt(args, "days");
        if (days == null || days == 0 || Math.abs(days) > MAX_SHIFT_DAYS) {
            throw new McpToolException("days must be a whole number from -" + MAX_SHIFT_DAYS + " to " + MAX_SHIFT_DAYS + ", not 0.");
        }
        if (root.kind() != McpKind.DREAM && root.kind() != McpKind.GOAL && root.kind() != McpKind.STEP) {
            throw new McpToolException("Give a dream, goal or step code.");
        }
        // V112 (FR-112-08): the same rules as the app, so finished items keep their dates.
        List<ObjectNode> planned = moveDates.getObject().preview(new DateMoveRequests.Move(MoveKind.valueOf(root.kind().name()),
                        support.records().id(root.record()), true, days, null, false, false, List.of(), List.of()))
                .items().stream().map(this::shifted).collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        // Earlier moves save children first, so no parent is ever saved before its child.
        if (days < 0) {
            java.util.Collections.reverse(planned);
        }
        if (planned.isEmpty()) {
            throw new McpToolException("Nothing under " + support.records().code(root.record()) + " has a date to move.");
        }
        if (planned.size() > MAX_CHANGES) {
            throw new McpToolException("This branch has " + planned.size() + " dated items, more than " + MAX_CHANGES
                    + ". Shift a smaller branch, such as one goal at a time.");
        }
        return planned;
    }

    private ObjectNode shifted(DateMoveResponse.MovedItem item) {
        McpKind kind = McpKind.valueOf(item.kind().name());
        ObjectNode change = JsonNodeFactory.instance.objectNode();
        change.put(ITEM, support.records().code(support.records().get(kind, item.id())));
        if (item.toStart() != null) {
            change.put(START, item.toStart().toString());
        }
        if (item.toEnd() != null) {
            change.put(kind == McpKind.TASK ? DUE : TARGET, item.toEnd().toString());
        }
        return normalize(change);
    }

    private ObjectNode normalize(JsonNode change) {
        return normalize(change, new LinkedHashMap<>());
    }

    /**
     * Checks one change and fills in the item's id, kind and last-changed time.
     * V74 (FR-74-09, FR-74-10): a bulk record, a new dream, and parents named by
     * an earlier row's ref; {@code refs} maps each ref to the matched record's
     * id, or to null when the item is new.
     */
    private ObjectNode normalize(JsonNode change, Map<String, Long> refs) {
        if (!change.isObject()) {
            throw new McpToolException("Each change must be an object.");
        }
        ObjectNode planned = checked(change, refs);
        // V90 (FR-90-29): applied as rows of a batch, with the values the changed fields have now.
        planned.set(RAW, change);
        if (planned.has(ITEM)) {
            McpKind kind = McpKind.valueOf(planned.get("kind").asString(""));
            JsonNode now = support.merge().tree(support.records().get(kind, planned.get("id").asLong(0)));
            ObjectNode base = planned.putObject(BASE);
            fieldPairs(kind).forEach((argument, field) -> {
                if (planned.has(argument)) {
                    base.set(field, now.get(field));
                }
            });
        }
        return planned;
    }

    private ObjectNode checked(JsonNode change, Map<String, Long> refs) {
        if (change.has(RECORD)) {
            return normalizeRecord(change.get(RECORD));
        }
        ObjectNode planned = JsonNodeFactory.instance.objectNode();
        String itemRef = optionalText(change, ITEM);
        String addKind = null;
        String parentRef = null;
        for (String key : ADD_KEYS) {
            String ref = optionalText(change, key);
            if (ref != null) {
                if (addKind != null || itemRef != null) {
                    throw new McpToolException("Give item or one add_..._to in each change, not both.");
                }
                addKind = key.substring(4, key.indexOf("_to")).toUpperCase(Locale.ROOT);
                parentRef = ref;
            }
        }
        if (itemRef == null && addKind == null) {
            throw new McpToolException("Each change needs item, add_dream_to, add_goal_to, add_step_to, add_task_to or add_record.");
        }
        McpKind kind;
        if (itemRef != null) {
            McpRecords.Found found = support.records().findByCode(itemRef);
            kind = found.kind();
            if (kind != McpKind.DREAM && kind != McpKind.GOAL && kind != McpKind.STEP && kind != McpKind.TASK) {
                throw new McpToolException(itemRef + ": a preview changes dreams, goals, steps and tasks.");
            }
            if (support.records().archived(found.record())) {
                throw new McpToolException(itemRef + " is archived. Restore it first.");
            }
            planned.put(ITEM, support.records().code(found.record()));
            planned.put("id", support.records().id(found.record()));
        } else {
            kind = McpKind.valueOf(addKind);
            McpKind parentKind = Objects.requireNonNull(McpPlanOps.parentKind(kind));
            String title = optionalText(change, "title");
            if (title == null) {
                throw new McpToolException("A new " + kind.label() + " under " + parentRef + " needs a title.");
            }
            planned.put(ADD, kind.name());
            Long matchedParent = null;
            boolean parentIsNew = false;
            if (parentRef.regionMatches(true, 0, NEW, 0, NEW.length())) {
                String name = parentRef.substring(NEW.length()).strip();
                if (!refs.containsKey(name)) {
                    throw new McpToolException(parentRef + ": no earlier row has ref \"" + name + "\".");
                }
                matchedParent = refs.get(name);
                parentIsNew = matchedParent == null;
                if (parentIsNew) {
                    planned.put(PARENT, "new " + name);
                    planned.put(PARENT_REF, name);
                }
            }
            if (!parentIsNew) {
                Object parent = matchedParent != null ? support.records().get(parentKind, matchedParent)
                        : support.records().find(parentKind, parentRef);
                Long parentId = support.records().id(parent);
                planned.put(PARENT, support.records().code(parent));
                planned.put("parent_id", parentId);
                // FR-74-10: an item whose title is already under the same parent is matched, not added again.
                for (Object sibling : ops.children(parentKind, parentId)) {
                    if (title.equalsIgnoreCase(support.merge().value(sibling, "title").asString(""))) {
                        planned.put(SKIP, support.records().code(sibling));
                        planned.put("matched_id", support.records().id(sibling));
                        break;
                    }
                }
            }
            String ref = optionalText(change, REF);
            if (ref != null) {
                if (refs.containsKey(ref)) {
                    throw new McpToolException("Two rows have ref \"" + ref + "\". Give each new item its own ref.");
                }
                refs.put(ref, planned.has("matched_id") ? planned.get("matched_id").asLong(0) : null);
                planned.put(REF, ref);
            }
            if (kind == McpKind.TASK && optionalDate(change, DUE) == null) {
                throw new McpToolException("A new task under " + parentRef + " needs a due_date.");
            }
        }
        planned.put("kind", kind.name());
        if (kind == McpKind.DREAM && planned.has(ADD) && change.has(DUE)) {
            throw new McpToolException("Use target_date for a dream; due_date is for tasks.");
        }
        copyText(change, planned, "title");
        copyDate(change, planned, START);
        if (kind == McpKind.TASK) {
            copyDate(change, planned, DUE);
            if (change.has(TARGET) && !change.has(DUE)) {
                copyDate(change, planned, TARGET);
                planned.set(DUE, planned.remove(TARGET));
            }
        } else {
            if (change.has(DUE)) {
                throw new McpToolException("Use target_date for a " + kind.label() + "; due_date is for tasks.");
            }
            copyDate(change, planned, TARGET);
        }
        Priority priority = optionalEnum(change, "priority", Priority.class);
        if (priority != null) {
            planned.put("priority", priority.name());
        }
        EnergyDemand energy = optionalEnum(change, ENERGY, EnergyDemand.class);
        if (energy != null) {
            if (kind != McpKind.TASK) {
                throw new McpToolException("energy is set on a task, not on a " + kind.label() + ".");
            }
            planned.put(ENERGY, energy.name());
        }
        String status = optionalText(change, "status");
        if (status != null) {
            planned.put("status", kind == McpKind.DREAM ? statusOf(change, DreamStatus.class) : statusOf(change, WorkStatus.class));
        }
        Integer order = optionalInt(change, ORDER);
        if (order != null) {
            if (order < 1) {
                throw new McpToolException("order starts at 1.");
            }
            planned.put(ORDER, order);
        }
        return planned;
    }

    /** FR-74-09: one new record of a bulk catalogue kind, checked now and saved with the rest. */
    private ObjectNode normalizeRecord(JsonNode record) {
        if (!record.isObject()) {
            throw new McpToolException("add_record must be an object: {kind, parent, fields}.");
        }
        McpCatalogKind kind = catalog.kind(requiredText(record, "kind"));
        if (!kind.bulk() || !kind.canAdd()) {
            throw new McpToolException("A " + kind.label() + " cannot be added in a preview. Use add_record for it.");
        }
        catalog.requireAccess(kind, true);
        ObjectNode planned = JsonNodeFactory.instance.objectNode();
        planned.put(RECORD, kind.name());
        Long parentId = catalog.parentId(kind, optionalText(record, PARENT));
        if (parentId != null) {
            planned.put("parent_id", parentId);
            planned.put(PARENT, optionalText(record, PARENT));
        }
        planned.set("fields", record.path("fields").isObject() ? record.get("fields") : JsonNodeFactory.instance.objectNode());
        return planned;
    }

    private static <E extends Enum<E>> String statusOf(JsonNode change, Class<E> type) {
        E value = optionalEnum(change, "status", type);
        if (value != null && "ARCHIVED".equals(value.name())) {
            throw new McpToolException("A preview cannot archive. Use archive_item.");
        }
        return Objects.requireNonNull(value).name();
    }

    private static void copyText(JsonNode from, ObjectNode to, String field) {
        String value = optionalText(from, field);
        if (value != null) {
            to.put(field, value);
        }
    }

    private static void copyDate(JsonNode from, ObjectNode to, String field) {
        if (from.has(field)) {
            LocalDate date = optionalDate(from, field);
            if (date == null) {
                to.putNull(field);
            } else {
                to.put(field, date.toString());
            }
        }
    }

    private Object savePreview(List<ObjectNode> planned) {
        Long userId = lookup.userId();
        Instant now = support.clock().instant();
        if (previews.countByUserIdAndAppliedAtIsNullAndExpiresAtAfter(userId, now) >= MAX_OPEN_PREVIEWS) {
            throw new McpToolException("There are already " + MAX_OPEN_PREVIEWS + " open previews. Apply one, or wait 30 minutes.");
        }
        List<Map<String, Object>> table = table(planned);
        Outcome tried = Objects.requireNonNull(dryRun.execute(status -> {
            status.setRollbackOnly();
            return tryAll(planned, "preview_plan_changes");
        }));
        ArrayNode stored = JsonNodeFactory.instance.arrayNode();
        planned.forEach(stored::add);
        String key = "pv_" + ConnectorSecrets.newToken().substring(0, 24);
        previews.save(ConnectorPreview.builder()
                .previewKey(key)
                .userId(userId)
                .grantId(support.grantId())
                .changes(support.merge().write(stored))
                .expiresAt(now.plus(PREVIEW_LIFETIME))
                .build());
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("preview_id", key);
        answer.put("expires_in_minutes", PREVIEW_LIFETIME.toMinutes());
        answer.put("changes", table);
        answer.put("count", planned.size());
        answer.put("would_be_refused", tried.problems());
        answer.put("warnings", tried.warnings());
        answer.put("next", tried.problems().isEmpty()
                ? "Show this table to the user. If they agree, call apply_plan_changes with this preview_id."
                : "Some changes would be refused. Fix them with a new preview before asking the user to apply.");
        return answer;
    }

    /** The old → new table the user approves (FR-72.1-13, FR-72.1-15). */
    private List<Map<String, Object>> table(List<ObjectNode> planned) {
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ObjectNode change : planned) {
            Map<String, Object> row = new LinkedHashMap<>();
            if (change.has(RECORD)) {
                row.put("new", catalog.kind(change.get(RECORD).asString("")).label());
                if (change.has(PARENT)) {
                    row.put("under", change.get(PARENT).asString(""));
                }
                row.put("fields", change.get("fields"));
                rows.add(row);
                continue;
            }
            McpKind kind = McpKind.valueOf(change.get("kind").asString(""));
            if (change.has(SKIP)) {
                row.put("already_there", change.get(SKIP).asString(""));
                row.put("title", change.path("title").asString(""));
                row.put("note", "Same title under " + change.get(PARENT).asString("") + ": not added again.");
                rows.add(row);
                continue;
            }
            if (change.has(ADD)) {
                row.put("new", kind.label());
                row.put("under", change.get(PARENT).asString(""));
                row.put("title", change.path("title").asString(""));
                for (String field : List.of(START, TARGET, DUE, "priority", "status", ENERGY, ORDER)) {
                    if (change.hasNonNull(field)) {
                        row.put(field, change.get(field).asString(""));
                    }
                }
            } else {
                Object current = support.records().get(kind, change.get("id").asLong(0));
                JsonNode now = support.merge().tree(current);
                row.put(ITEM, change.get(ITEM).asString(""));
                row.put("title", now.path("title").asString(""));
                Map<String, String> fields = new TreeMap<>();
                fieldPairs(kind).forEach((argument, field) -> {
                    if (change.has(argument)) {
                        fields.put(argument, show(now.get(field)) + " → " + show(change.get(argument)));
                    }
                });
                if (change.has(ORDER)) {
                    fields.put(ORDER, "place " + change.get(ORDER).asInt(0));
                }
                row.put("changes", fields);
            }
            rows.add(row);
        }
        return rows;
    }

    private static String show(@Nullable JsonNode value) {
        return value == null || value.isNull() || value.asString("").isEmpty() ? "(none)" : value.asString("");
    }

    /** Preview argument → request field, per kind. */
    private static Map<String, String> fieldPairs(McpKind kind) {
        Map<String, String> pairs = new LinkedHashMap<>();
        pairs.put("title", "title");
        pairs.put(START, "startDate");
        pairs.put(kind == McpKind.TASK ? DUE : TARGET, kind == McpKind.TASK ? "dueDate" : "targetDate");
        pairs.put("priority", "priority");
        pairs.put("status", "status");
        if (kind == McpKind.TASK) {
            pairs.put(ENERGY, "energyDemand");
        }
        return pairs;
    }

    // -------------------------------------------------------------------- apply

    private Object apply(JsonNode args) {
        String key = requiredText(args, "preview_id");
        ConnectorPreview preview = previews.findByPreviewKeyAndUserId(key, lookup.userId())
                .orElseThrow(() -> McpToolException.notFound("No preview has the id " + key + ". Make a new preview."));
        if (preview.getAppliedAt() != null) {
            throw new McpToolException("This preview was already saved. Use list_my_changes to see it.");
        }
        if (preview.getExpiresAt().isBefore(support.clock().instant())) {
            throw new McpToolException("This preview expired after 30 minutes. Make a new preview and show it to the user again.");
        }
        Long grantId = support.grantId();
        if (preview.getGrantId() != null && !preview.getGrantId().equals(grantId)) {
            throw new McpToolException("This preview was made by another connection. Make a new preview.");
        }
        List<McpBatches.PreviewRow> rows = new ArrayList<>();
        support.merge().read(preview.getChanges()).forEach(node -> {
            JsonNode raw = node.path(RAW);
            String ref = raw.path(REF).asString(null);
            rows.add(new McpBatches.PreviewRow(new McpBatchOps.Row(ref, McpBatchOps.PLAN_ROW, raw),
                    node.has(BASE) ? new McpBatchOps.Base(node.path("kind").asString(""), node.path("id").asLong(0), node.get(BASE)) : null));
        });
        // Each row is saved in its own transaction, so the preview counts as used from here on.
        preview.setAppliedAt(support.clock().instant());
        previews.save(preview);
        return batches.getObject().applyPreview(key, rows);
    }

    /** V90 (FR-90-13): saves one row on its own; answers the item it matches when that is already in the plan. */
    McpRecords.@Nullable Found saveRow(JsonNode row, String tool, java.util.function.Predicate<String> ownBatch) {
        ObjectNode change = normalize(row, new LinkedHashMap<>());
        if (change.has(SKIP)) {
            String code = change.get(SKIP).asString("");
            if (!ownBatch.test(code)) {
                return support.records().findByCode(code);
            }
            change.remove(SKIP);
        }
        Work work = new Work();
        applyOne(change, tool, null, work);
        work.orders.forEach((parentKey, children) -> applyOrder(parentKey, children, tool, null));
        return null;
    }

    /** V90 (FR-90-15): a shifted branch saved as one item. */
    void saveShift(JsonNode args, String tool) {
        Work work = new Work();
        plannedShift(args).forEach(change -> applyOne(change, tool, null, work));
    }

    /** BR-72.1-05: the date warnings of the items a batch touched. */
    List<String> dateWarnings(Set<String> codes) {
        return warnings(codes);
    }

    /** What trying or saving a preview gave. */
    record Outcome(List<String> problems, List<String> warnings) {

        Outcome {
            problems = com.visionmapping.util.Copies.list(problems);
            warnings = com.visionmapping.util.Copies.list(warnings);
        }
    }

    /** What is gathered while changes are saved. */
    private static final class Work {
        private final Set<String> touched = new LinkedHashSet<>();
        private final Map<String, List<ObjectNode>> orders = new LinkedHashMap<>();
        private final Map<String, Long> refIds = new LinkedHashMap<>();
    }

    /**
     * Tries every change in order, then the new orders, collecting each
     * refusal instead of stopping, so the user sees them all at once.
     */
    private Outcome tryAll(List<ObjectNode> planned, String tool) {
        List<String> problems = new ArrayList<>();
        Work work = new Work();
        for (ObjectNode change : planned) {
            String label = change.has(ITEM) ? change.get(ITEM).asString("") : change.has(RECORD) ? "New " + change.get(RECORD).asString("")
                    : "New " + change.get("kind").asString("").toLowerCase(Locale.ROOT) + " \"" + change.path("title").asString("") + "\"";
            try {
                applyOne(change, tool, null, work);
            } catch (McpToolException | BusinessRuleException | ResourceNotFoundException | StateConflictException refused) {
                problems.add(label + ": " + refused.getMessage());
            }
        }
        work.orders.forEach((parentKey, children) -> {
            try {
                applyOrder(parentKey, children, tool, null);
            } catch (McpToolException | BusinessRuleException | ResourceNotFoundException refused) {
                problems.add("Order under " + parentKey.replace(':', ' ').toLowerCase(Locale.ROOT) + ": " + refused.getMessage());
            }
        });
        List<String> warnings = problems.isEmpty() ? warnings(work.touched) : List.of();
        return new Outcome(problems, warnings);
    }

    /** Saves one change; its new place among its siblings, if any, waits in work.orders. */
    private void applyOne(ObjectNode change, String tool, @Nullable String batchId, Work work) {
        if (change.has(RECORD)) {
            McpCatalogKind kind = catalog.kind(change.get(RECORD).asString(""));
            Long parentId = change.has("parent_id") ? change.get("parent_id").asLong(0) : null;
            catalog.add(tool, kind, parentId, change.get("fields"), batchId);
        } else if (change.has(SKIP)) {
            if (change.has(REF)) {
                work.refIds.put(change.get(REF).asString(""), change.get("matched_id").asLong(0));
            }
        } else if (change.has(ADD)) {
            if (change.has(PARENT_REF)) {
                Long parentId = work.refIds.get(change.get(PARENT_REF).asString(""));
                if (parentId == null) {
                    throw new McpToolException("its parent \"" + change.get(PARENT_REF).asString("") + "\" was not added.");
                }
                change.put("parent_id", parentId);
            }
            Object created = add(change, tool, batchId);
            work.touched.add(String.valueOf(support.records().code(created)));
            if (change.has(REF)) {
                work.refIds.put(change.get(REF).asString(""), support.records().id(created));
            }
        } else {
            McpKind kind = McpKind.valueOf(change.get("kind").asString(""));
            Object current = support.records().get(kind, change.get("id").asLong(0));
            Map<String, Object> fields = fields(kind, change);
            if (!fields.isEmpty()) {
                support.edit(tool, kind, current, fields, batchId);
            }
            work.touched.add(change.get(ITEM).asString(""));
            if (change.has(ORDER)) {
                McpKind parentKind = Objects.requireNonNull(McpPlanOps.parentKind(kind));
                Long parentId = support.merge().value(current, McpPlanOps.parentField(kind)).asLong(0);
                work.orders.computeIfAbsent(parentKind.name() + ":" + parentId, ignored -> new ArrayList<>()).add(change);
            }
        }
    }

    private void applyOrder(String parentKey, List<ObjectNode> children, String tool, @Nullable String batchId) {
        McpKind parentKind = McpKind.valueOf(parentKey.substring(0, parentKey.indexOf(':')));
        Long parentId = Long.valueOf(parentKey.substring(parentKey.indexOf(':') + 1));
        Object parent = support.records().get(parentKind, parentId);
        List<Long> order = ops.childIds(parentKind, parentId);
        List<ObjectNode> byPlace = new ArrayList<>(children);
        byPlace.sort(java.util.Comparator.comparingInt(change -> change.get(ORDER).asInt(0)));
        for (ObjectNode change : byPlace) {
            order = McpPlanOps.placed(order, change.get("id").asLong(0), change.get(ORDER).asInt(0));
        }
        ops.reorder(tool, parentKind, parent, order, batchId);
    }

    /** BR-72.1-05: dates that break the parent-child order are warnings, as on the Timeline. */
    private List<String> warnings(Set<String> touched) {
        return ops.dateProblems(support.today()).stream()
                .filter(problem -> touched.contains(problem.code()))
                .filter(problem -> problem.problem().contains("before") || problem.problem().contains("after"))
                .map(problem -> problem.code() + " " + problem.problem())
                .distinct()
                .limit(McpArgs.MAX_LIST)
                .toList();
    }

    private static Map<String, Object> fields(McpKind kind, ObjectNode change) {
        Map<String, Object> fields = new LinkedHashMap<>();
        fieldPairs(kind).forEach((argument, field) -> {
            if (change.has(argument)) {
                fields.put(field, change.get(argument));
            }
        });
        if (kind == McpKind.TASK && fields.containsKey("dueDate") && fields.get("dueDate") instanceof JsonNode due && due.isNull()) {
            throw new McpToolException("A task needs a due date.");
        }
        return fields;
    }

    private Object add(ObjectNode change, String tool, @Nullable String batchId) {
        McpKind kind = McpKind.valueOf(change.get("kind").asString(""));
        Long parentId = change.get("parent_id").asLong(0);
        String title = change.get("title").asString("");
        LocalDate start = date(change, START);
        Priority priority = change.has("priority") ? Priority.valueOf(change.get("priority").asString("")) : Priority.MEDIUM;
        WorkStatus status = change.has("status") && kind != McpKind.DREAM ? WorkStatus.valueOf(change.get("status").asString(""))
                : WorkStatus.NOT_STARTED;
        Object created = switch (kind) {
            case DREAM -> dreams.createDream(support.valid(new DreamRequest(parentId, title, null, null, null, DreamType.LONG_TERM,
                    priority, null, date(change, TARGET), change.has("status") ? DreamStatus.valueOf(change.get("status").asString(""))
                    : DreamStatus.IDEA, false, null, null, ScheduleMode.BOTTOM_UP, null, null, null, null, null, null, null, null,
                    start)));
            case GOAL -> goals.createGoal(support.valid(new GoalRequest(parentId, title, null, null, priority, null,
                    date(change, TARGET), status, false, null, ScheduleMode.BOTTOM_UP, null, start)));
            case STEP -> steps.createStep(support.valid(new VisionStepRequest(parentId, title, null, support.defaultOwner(),
                    ops.children(McpKind.GOAL, parentId).size() + 1, false, priority, date(change, TARGET), status,
                    null, null, null, null, start)));
            case TASK -> tasks.createTask(support.valid(new TaskItemRequest(parentId, title, null, support.defaultOwner(),
                    priority, null, start, date(change, DUE), status, BigDecimal.ZERO, null, null, null, null,
                    change.has(ENERGY) ? EnergyDemand.valueOf(change.get(ENERGY).asString("")) : null, null)));
            default -> throw new McpToolException("A preview adds dreams, goals, steps and tasks.");
        };
        support.recordChange(tool, kind.name(), support.records().id(created), support.records().code(created),
                "added", null, batchId);
        return created;
    }

    @Nullable
    private static LocalDate date(JsonNode change, String field) {
        JsonNode value = change.get(field);
        return value == null || value.isNull() ? null : LocalDate.parse(value.asString(""));
    }

    // -------------------------------------------------------------------- read

    private Object listDateProblems(JsonNode args) {
        List<Map<String, Object>> found = ops.dateProblems(support.today()).stream().map(problem -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("code", problem.code());
            row.put("problem", problem.problem());
            return row;
        }).toList();
        Map<String, Object> answer = capped("problems", found);
        answer.put("open_in_vms", support.frontendUrl() + "/vision-map/timeline");
        return answer;
    }
}
