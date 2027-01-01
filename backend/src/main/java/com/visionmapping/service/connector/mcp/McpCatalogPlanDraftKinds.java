package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.arrayProp;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;
import static com.visionmapping.service.connector.mcp.McpPlanDraftEditor.GOALS;
import static com.visionmapping.service.connector.mcp.McpPlanDraftEditor.HELPERS;
import static com.visionmapping.service.connector.mcp.McpPlanDraftEditor.RISKS;
import static com.visionmapping.service.connector.mcp.McpPlanDraftEditor.STEPS;
import static com.visionmapping.service.connector.mcp.McpPlanDraftEditor.TASKS;

import com.visionmapping.dto.request.PlanCapacityRequest;
import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanDraftRequest;
import com.visionmapping.dto.request.PlanFillDatesRequest;
import com.visionmapping.dto.request.PlanSaveRequest;
import com.visionmapping.dto.response.AiPlanResponses.DraftCheck;
import com.visionmapping.dto.response.AiPlanResponses.DraftIssue;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.PlanDraftResponse;
import com.visionmapping.dto.response.PlanScheduleResponses.DateChange;
import com.visionmapping.dto.response.PlanScheduleResponses.DateProposal;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.service.ai.PlanBuilderDraftService;
import com.visionmapping.service.ai.PlanDraftCheckService;
import com.visionmapping.service.ai.PlanScheduleService;
import com.visionmapping.service.ai.PlanUndoService;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * V149 phases 1 and 2: Build my plan by conversation. The draft of one dream is
 * read and changed item by item, checked by the app's rules, dated, added to
 * the plan and taken back. The app's own AI is never called.
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpCatalogPlanDraftKinds implements McpCatalogContributor {

    private static final String KEY = "key";
    private static final String TITLE = "title";
    private static final String ITEMS = "items";
    private static final String EXISTING = "existing";
    private static final String PARTNER = "partner";
    private static final String STAGE = "stage";
    private static final String CONFIRM = "confirm";
    private static final String FIRST_STAGE = "GOALS";
    private static final String LANGUAGE = "en";
    private static final List<String> STAGES = List.of("DREAM", "INNER", "GOALS", "STEPS", "TASKS", "WHEN", "REVIEW");
    private static final String CHANGE_BACK = "Change it back with update_item or remove_item.";

    private final PlanBuilderDraftService drafts;
    private final PlanDraftCheckService draftCheck;
    private final PlanScheduleService schedule;
    private final PlanUndoService planUndo;
    private final McpSupport support;
    private final ObjectMapper objectMapper;

    @Override
    public int order() {
        return 26;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(draftKind(), capacityKind());
    }

    private McpCatalogKind draftKind() {
        return McpCatalogKind.builder()
                .name("plan_draft").store("PLANDRAFT").label("Build my plan draft")
                .description("Build my plan draft of a dream: goals, steps, tasks, risks and helpers before they are added to "
                        + "the plan. Nothing in it counts until add_to_plan. Each item has a key for update_item and remove_item.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .list(query -> drafts.inProgress().stream()
                        .filter(draft -> query.parentId() == null || query.parentId().equals(draft.dreamId())).toList())
                .get(dreamId -> drafts.get(dreamId).map(this::show).orElse(null))
                .views(views())
                .actions(actions(
                        onRecord("add_goal", "Adds goals to the draft, or a saved goal to work under.",
                                items("Each: title, description, success_criteria, target_date, priority, moonshot; "
                                        + "or existing with a goal code."),
                                List.of(ITEMS), CHANGE_BACK, this::addGoals),
                        onRecord("add_step", "Adds steps under a goal of the draft.", with("goal", "The draft goal's key.",
                                        items("Each: title, description, owner, target_date, priority, complex, resources, "
                                                + "estimated_hours, starts_after (a step key), gap_kind; or existing with a step code.")),
                                List.of("goal", ITEMS), CHANGE_BACK, this::addSteps),
                        onRecord("add_task", "Adds tasks under a step of the draft.", with("step", "The draft step's key.",
                                        items("Each: title, owner, due_date, priority, estimated_hours, status, blocker_reason.")),
                                List.of("step", ITEMS), CHANGE_BACK, this::addTasks),
                        onRecord("add_risk", "Adds risks, which become obstacles.",
                                items("Each: title, description, obstacle_type, severity, solution, on (a step key, or "
                                        + "newstep: and a goal key), helper (a helper key)."),
                                List.of(ITEMS), CHANGE_BACK, (id, in) -> addFlat(id, in, RISKS, "r", TITLE)),
                        onRecord("add_helper", "Adds people or resources the plan needs.",
                                items("Each: role, name, support_type, partner (a partner code), on (a goal or step key)."),
                                List.of(ITEMS), CHANGE_BACK, (id, in) -> addFlat(id, in, HELPERS, "h", "role")),
                        onRecord("update_item", "Changes only the fields sent on one item; \"\" clears an optional one.",
                                Map.of(KEY, prop("string", "The item's key."),
                                        "fields", prop("object", "The fields to change, named as when adding it.")),
                                List.of(KEY, "fields"), "Send the old values again.", this::updateItem),
                        onRecord("remove_item", "Takes an item and what is under it out of the draft. A saved goal or step stays "
                                        + "in the plan.", Map.of(KEY, prop("string", "The item's key.")),
                                List.of(KEY), "Add it again.", this::removeItem),
                        onRecord("set_stage", "Says which stage the page opens on.",
                                Map.of(STAGE, enumProp("The stage.", STAGES)), List.of(STAGE), "Set the old stage again.",
                                this::setStage),
                        onRecord("keep", "Keeps the draft for 90 more days.", Map.of(), List.of(), "It stays kept.",
                                (id, in) -> show(drafts.keep(id))),
                        onRecord("discard", "Deletes the draft for good. The saved plan stays.",
                                Map.of(CONFIRM, prop("boolean", "true only after the user said to delete the draft.")),
                                List.of(CONFIRM), "Cannot be undone: ask the user first.", this::discard),
                        onRecord("fill_dates", "Writes proposed dates into the draft; see the views dates first.",
                                Map.of("mode", enumProp("FILL gives missing dates, FIX also moves broken ones, SPREAD moves work "
                                        + "out of full weeks, MORE_TIME fits every week.", names(PlanFillDatesRequest.Mode.values()))),
                                List.of("mode"), "Change the dates with update_item.", this::fillDates),
                        onRecord("add_to_plan", "Adds the draft's new goals, steps, tasks, risks and helpers to the plan, then "
                                        + "removes the draft. Run view check first and tell the user what it creates.",
                                Map.of("keep", arrayProp("SHOULD problems the user chose to keep, from view check.",
                                        McpArgs.MAX_LIST, Map.of("type", "object", "properties", Map.of(
                                                "rule", prop("string", "The rule, such as R-02."),
                                                "kind", prop("string", "The problem's kind."),
                                                "item_key", prop("string", "The item's key, if it has one."))))),
                                List.of(), "Undo with undo_last_add for 7 days.", this::addToPlan),
                        onRecord("undo_last_add", "Archives what the last add_to_plan made.",
                                Map.of("include_dream", prop("boolean", "Also archive a dream the Dream Coach made for it.")),
                                List.of(), NOT_UNDONE, (id, in) -> {
                                    planUndo.undoLast(id, Boolean.TRUE.equals(optionalBoolean(in, "include_dream")));
                                    return Map.of("undone", true);
                                })))
                .build();
    }

    private Map<String, Function<Long, Object>> views() {
        Map<String, Function<Long, Object>> views = new LinkedHashMap<>();
        views.put("check", this::check);
        views.put("load", schedule::load);
        views.put("last_add", dreamId -> planUndo.last(dreamId).<Object>map(last -> last)
                .orElseGet(() -> Map.of("note", "There is no added plan to undo.")));
        for (PlanFillDatesRequest.Mode mode : PlanFillDatesRequest.Mode.values()) {
            views.put(mode == PlanFillDatesRequest.Mode.FILL ? "dates" : "dates_" + mode.name().toLowerCase(java.util.Locale.ROOT),
                    dreamId -> schedule.propose(dreamId, mode));
        }
        return views;
    }

    private McpCatalogKind capacityKind() {
        return McpCatalogKind.builder()
                .name("plan_capacity").store("CAPACITY").label("hours a week for plans")
                .description("The hours a week and working days for plan work, and the hours already planned each week.")
                .key(McpCatalogKind.Key.SINGLE)
                .requestType(PlanCapacityRequest.class)
                .list(query -> one(schedule.capacity()))
                .get(id -> schedule.capacity())
                .update((id, request) -> schedule.saveCapacity((PlanCapacityRequest) request))
                .build();
    }

    private static Map<String, Object> items(String description) {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put(ITEMS, arrayProp(description, McpPlanDraftEditor.MAX_ITEMS_AT_ONCE, Map.of("type", "object")));
        return inputs;
    }

    private static Map<String, Object> with(String name, String description, Map<String, Object> inputs) {
        inputs.put(name, prop("string", description));
        return inputs;
    }

    // ---------------------------------------------------------------- reading

    private Map<String, Object> show(PlanDraftResponse draft) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("dream_id", draft.dreamId());
        answer.put(STAGE, draft.stage());
        answer.put("updated_at", String.valueOf(draft.updatedAt()));
        answer.put("expires_at", String.valueOf(draft.expiresAt()));
        answer.put("content", McpPlanDraftEditor.readable(objectMapper.valueToTree(draft.content())));
        return answer;
    }

    private Object check(Long dreamId) {
        DraftCheck check = draftCheck.check(dreamId, LANGUAGE, true);
        List<Map<String, Object>> problems = new ArrayList<>();
        for (DraftIssue issue : check.issues()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("level", issue.level());
            row.put("rule", issue.rule());
            row.put("kind", issue.kind());
            if (issue.itemKey() != null) {
                row.put("item_key", issue.itemKey());
                row.put("item", issue.itemTitle());
            }
            row.put("problem", issue.problem());
            row.put("fix", issue.fix());
            problems.add(row);
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("problems", problems);
        answer.put("add_would", check.preview());
        answer.put("note", "A MUST problem stops add_to_plan. A SHOULD problem needs the user's choice to keep it.");
        return answer;
    }

    // --------------------------------------------------------------- changing

    private McpPlanDraftEditor open(Long dreamId) {
        return new McpPlanDraftEditor(objectMapper, drafts.get(dreamId).map(PlanDraftResponse::content).orElse(null));
    }

    private McpPlanDraftEditor existing(Long dreamId) {
        return new McpPlanDraftEditor(objectMapper, drafts.stored(dreamId));
    }

    /** Saves through the app's own service, with its field limits. */
    private PlanDraftResponse save(Long dreamId, McpPlanDraftEditor editor, @Nullable String stage) {
        String wanted = stage != null ? stage : drafts.get(dreamId).map(PlanDraftResponse::stage).orElse(FIRST_STAGE);
        PlanDraftContent content = editor.content();
        return drafts.save(dreamId, support.valid(new PlanDraftRequest(wanted, content)));
    }

    private Object changed(Long dreamId, McpPlanDraftEditor editor, List<String> keys) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("draft", show(save(dreamId, editor, null)));
        answer.put("keys", keys);
        return answer;
    }

    /** The rows of items, each checked for fields Claude does not know (FR-149-06). */
    private static List<JsonNode> rows(JsonNode inputs, Set<String> allowed, String where) {
        JsonNode items = inputs.path(ITEMS);
        if (!items.isArray() || items.isEmpty() || items.size() > McpPlanDraftEditor.MAX_ITEMS_AT_ONCE) {
            throw new McpToolException("Give items: a list of 1 to " + McpPlanDraftEditor.MAX_ITEMS_AT_ONCE + ".");
        }
        List<JsonNode> rows = new ArrayList<>();
        for (JsonNode row : items) {
            if (!row.isObject()) {
                throw new McpToolException("Each of items is an object of fields.");
            }
            McpInputCheck.checkFields(allowed, row, where + " " + (rows.size() + 1));
            rows.add(row);
        }
        return rows;
    }

    private static Set<String> allowed(Map<String, McpPlanDraftEditor.Field> fields, String... more) {
        Set<String> names = new LinkedHashSet<>(fields.keySet());
        names.addAll(List.of(more));
        return names;
    }

    private static void requireTitle(ObjectNode item, String field) {
        if (item.path(field).asString("").isBlank()) {
            throw new McpToolException("Each item needs " + field + ".");
        }
    }

    /** As the other add tools: Medium when Claude names none (rule R-03 needs one on a task). */
    private static void defaultPriority(ObjectNode item) {
        if (!item.has("priority") && !item.has("existingId")) {
            item.put("priority", Priority.MEDIUM.name());
        }
    }

    private Object addGoals(Long dreamId, JsonNode inputs) {
        McpPlanDraftEditor editor = open(dreamId);
        ArrayNode goals = McpPlanDraftEditor.list(editor.root(), GOALS);
        List<String> keys = new ArrayList<>();
        for (JsonNode row : rows(inputs, allowed(McpPlanDraftEditor.GOAL_FIELDS, EXISTING), "goal")) {
            ObjectNode goal = editor.add(goals, "g");
            String code = optionalText(row, EXISTING);
            if (code != null) {
                GoalResponse saved = support.resolveGoal(code);
                if (!saved.dreamId().equals(dreamId)) {
                    throw new McpToolException(saved.code() + " belongs to another dream.");
                }
                goal.put("existingId", saved.id());
                goal.put(TITLE, saved.title());
                if (saved.targetDate() != null) {
                    goal.put("targetDate", saved.targetDate().toString());
                }
            }
            editor.apply(goal, row, McpPlanDraftEditor.GOAL_FIELDS);
            requireTitle(goal, TITLE);
            defaultPriority(goal);
            keys.add(goal.path(KEY).asString(""));
        }
        return changed(dreamId, editor, keys);
    }

    private Object addSteps(Long dreamId, JsonNode inputs) {
        McpPlanDraftEditor editor = open(dreamId);
        ObjectNode goal = editor.require(text(inputs, "goal"), GOALS, "goal");
        ArrayNode steps = McpPlanDraftEditor.list(goal, STEPS);
        List<String> keys = new ArrayList<>();
        for (JsonNode row : rows(inputs, allowed(McpPlanDraftEditor.STEP_FIELDS, EXISTING), "step")) {
            ObjectNode step = editor.add(steps, "s");
            String code = optionalText(row, EXISTING);
            if (code != null) {
                VisionStepResponse saved = support.resolveStep(code);
                if (saved.goalId() == null || saved.goalId() != goal.path("existingId").asLong(0)) {
                    throw new McpToolException(saved.code() + " is not a step of that saved goal.");
                }
                step.put("existingId", saved.id());
                step.put(TITLE, saved.title());
                step.put("complex", saved.complex());
                if (saved.targetDate() != null) {
                    step.put("targetDate", saved.targetDate().toString());
                }
            }
            editor.apply(step, row, McpPlanDraftEditor.STEP_FIELDS);
            requireTitle(step, TITLE);
            defaultPriority(step);
            keys.add(step.path(KEY).asString(""));
        }
        return changed(dreamId, editor, keys);
    }

    private Object addTasks(Long dreamId, JsonNode inputs) {
        McpPlanDraftEditor editor = open(dreamId);
        ObjectNode step = editor.require(text(inputs, "step"), STEPS, "step");
        ArrayNode tasks = McpPlanDraftEditor.list(step, TASKS);
        List<String> keys = new ArrayList<>();
        for (JsonNode row : rows(inputs, allowed(McpPlanDraftEditor.TASK_FIELDS), "task")) {
            ObjectNode task = editor.add(tasks, "t");
            editor.apply(task, row, McpPlanDraftEditor.TASK_FIELDS);
            requireTitle(task, TITLE);
            defaultPriority(task);
            keys.add(task.path(KEY).asString(""));
        }
        return changed(dreamId, editor, keys);
    }

    private Object addFlat(Long dreamId, JsonNode inputs, String list, String prefix, String needed) {
        McpPlanDraftEditor editor = open(dreamId);
        ArrayNode items = McpPlanDraftEditor.list(editor.root(), list);
        Map<String, McpPlanDraftEditor.Field> fields = McpPlanDraftEditor.fieldsOf(list);
        boolean helper = HELPERS.equals(list);
        List<String> keys = new ArrayList<>();
        Set<String> names = helper ? allowed(fields, PARTNER) : allowed(fields);
        for (JsonNode row : rows(inputs, names, helper ? "helper" : "risk")) {
            ObjectNode item = editor.add(items, prefix);
            editor.apply(item, row, fields);
            if (helper) {
                partner(item, row);
            }
            requireTitle(item, needed);
            keys.add(item.path(KEY).asString(""));
        }
        return changed(dreamId, editor, keys);
    }

    /** A helper who is one of the person's partners; "" takes the link away. */
    private void partner(ObjectNode helper, JsonNode row) {
        if (!row.has(PARTNER)) {
            return;
        }
        String ref = optionalText(row, PARTNER);
        if (ref == null) {
            helper.remove("partnerId");
            helper.remove("partnerName");
            return;
        }
        Object found = support.records().find(McpKind.PARTNER, ref);
        helper.put("partnerId", support.records().id(found));
        helper.put("partnerName", String.valueOf(support.summary(McpKind.PARTNER, found).get("name")));
    }

    private Object updateItem(Long dreamId, JsonNode inputs) {
        McpPlanDraftEditor editor = existing(dreamId);
        McpPlanDraftEditor.Found found = editor.find(text(inputs, KEY));
        JsonNode fields = inputs.path("fields");
        if (!fields.isObject() || fields.isEmpty()) {
            throw new McpToolException("Give at least one field to change in fields.");
        }
        Map<String, McpPlanDraftEditor.Field> known = McpPlanDraftEditor.fieldsOf(found.list());
        boolean helper = HELPERS.equals(found.list());
        McpInputCheck.checkFields(helper ? allowed(known, PARTNER) : known.keySet(), fields, "this item");
        editor.apply(found.item(), fields, known);
        if (helper) {
            partner(found.item(), fields);
        }
        requireTitle(found.item(), helper ? "role" : TITLE);
        return changed(dreamId, editor, List.of(found.item().path(KEY).asString("")));
    }

    private Object removeItem(Long dreamId, JsonNode inputs) {
        McpPlanDraftEditor editor = existing(dreamId);
        McpPlanDraftEditor.Found found = editor.find(text(inputs, KEY));
        found.siblings().remove(found.index());
        return changed(dreamId, editor, List.of(text(inputs, KEY)));
    }

    private Object setStage(Long dreamId, JsonNode inputs) {
        String stage = text(inputs, STAGE).toUpperCase(java.util.Locale.ROOT);
        if (!STAGES.contains(stage)) {
            throw new McpToolException("\"stage\" must be one of " + STAGES + ".");
        }
        return show(save(dreamId, existing(dreamId), stage));
    }

    private Object discard(Long dreamId, JsonNode inputs) {
        if (!Boolean.TRUE.equals(optionalBoolean(inputs, CONFIRM))) {
            throw new McpToolException("Deleting a draft cannot be undone. Ask the user, then send confirm true.");
        }
        drafts.stored(dreamId);
        drafts.discard(dreamId);
        return Map.of("discarded", true);
    }

    private Object fillDates(Long dreamId, JsonNode inputs) {
        PlanFillDatesRequest.Mode mode = optionalEnum(inputs, "mode", PlanFillDatesRequest.Mode.class);
        McpPlanDraftEditor editor = existing(dreamId);
        DateProposal proposal = schedule.propose(dreamId, mode == null ? PlanFillDatesRequest.Mode.FILL : mode);
        int written = 0;
        for (DateChange change : proposal.changes()) {
            ObjectNode item = editor.find(change.itemKey()).item();
            item.put("TASK".equals(change.itemType()) ? "dueDate" : "targetDate", change.to().toString());
            written++;
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("dates_written", written);
        answer.put("proposal", proposal);
        answer.put("draft", show(save(dreamId, editor, null)));
        return answer;
    }

    private Object addToPlan(Long dreamId, JsonNode inputs) {
        List<PlanSaveRequest.AcceptedItem> kept = new ArrayList<>();
        inputs.path("keep").forEach(row -> {
            McpInputCheck.checkFields(List.of("rule", "kind", "item_key"), row, "keep");
            kept.add(new PlanSaveRequest.AcceptedItem(text(row, "rule"), text(row, "kind"), optionalText(row, "item_key")));
        });
        var result = drafts.add(dreamId, PlanSaveRequest.consentOf(support.valid(new PlanSaveRequest(List.of(), kept))));
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("goals", added(McpKind.GOAL, result.goalIds()));
        answer.put("steps", added(McpKind.STEP, result.stepIds()));
        answer.put("tasks", added(McpKind.TASK, result.taskIds()));
        answer.put("obstacles", result.obstacleIds().size());
        answer.put("new_partners", result.partnerIds().size());
        answer.put("new_helpers", result.helperIds().size());
        return answer;
    }

    private List<Map<String, Object>> added(McpKind kind, List<Long> ids) {
        return ids.stream().map(id -> support.summary(kind, support.records().get(kind, id))).toList();
    }
}
