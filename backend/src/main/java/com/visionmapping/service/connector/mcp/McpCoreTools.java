package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.capped;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalNumber;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpArgs.text;
import static com.visionmapping.service.connector.mcp.McpTool.read;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.EnergyDemand;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.DailyPlanService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.PlanDates;
import com.visionmapping.service.support.ProgressOverride;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V72 (FR-72-12 to FR-72-19): the first tools: read the plan, add goals,
 * steps, tasks and obstacles, update tasks and put items in Today.
 * V72.1 (FR-72.1-06, FR-72.1-34): start dates, and every task field.
 */
@Component
@RequiredArgsConstructor
public class McpCoreTools implements McpToolProvider {

    static final int MAX_WRITE_ITEMS = 20;
    static final int MAX_FOCUS = 3;
    static final int MAX_TREE_NODES = 300;
    static final String BLOCKED_NEEDS_REASON = "A blocked task needs a reason. Ask the user what is blocking it.";
    static final String DATE = "YYYY-MM-DD.";

    private final McpSupport support;
    private final VisionAreaService areas;
    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final ObstacleService obstacles;
    private final DailyPlanService dailyPlan;
    private final DailyLogService dailyLog;
    private final McpCatalog catalog;
    private final McpDetails details;

    @Override
    public int order() {
        return 0;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(
                read("get_today", "Today",
                        "What the user should work on today: Focus (up to three), Stuck, Waiting, In progress, Coming up, Late and Due today. "
                                + "Use it when the user asks what to do now or how today looks.",
                        schema(Map.of("date", prop("string", "Optional day as YYYY-MM-DD. Defaults to today in the user's time zone.")), List.of()),
                        this::getToday),
                read("list_dreams", "List vision areas and dreams",
                        "The user's vision areas, and their dreams with code, status, start and target dates and progress. "
                                + "Use it first to find which dream or area the user means.",
                        schema(Map.of("include_archived", prop("boolean", "Also list archived dreams. Default false.")), List.of()),
                        this::listDreams),
                read("get_plan", "Plan of one dream",
                        "One dream's goals, steps and tasks with status, dates and progress. Give the dream code (D-001), id or part of its title.",
                        schema(Map.of("dream", prop("string", "Dream code such as D-001, its id, or part of its title.")), List.of("dream")),
                        this::getPlan),
                read("find_items", "Find anything by name",
                        "Searches the names of everything the user keeps: vision areas, dreams, goals, steps, tasks, obstacles, helpers, "
                                + "partners, messages and every kind from describe_kinds (milestones, habits, verses, …). Use it to "
                                + "find the code or id of what the user names. Private reflections only with their permission.",
                        schema(Map.of("query", prop("string", "Words to look for in names and titles."),
                                "kind", prop("string", "Optional: limit to one kind, such as goal, partner or verse.")), List.of("query")),
                        this::findItems),
                read("list_blocked", "Blocked work",
                        "Blocked tasks and steps with the blocker reason and the open obstacles on them. Use it when the user is stuck.",
                        schema(Map.of(), List.of()), this::listBlocked),
                read("list_late", "Late work",
                        "Tasks and steps whose due or target date has passed and that are not completed.",
                        schema(Map.of(), List.of()), this::listLate),
                read("get_item", "One item in full",
                        "Every detail of one vision area (VA-), dream (D-), goal (G-), step (S-), task (T-), helper (H-) or partner (P-) "
                                + "by its code, with its parent. For an obstacle, message or review use get_record with its kind and id.",
                        schema(Map.of("code", prop("string", "The item's code, such as T-004.")), List.of("code")),
                        this::getItem),
                read("list_helpers_and_partners", "Helpers for an obstacle",
                        "The helpers and partners linked to one obstacle, with their help status. Get the obstacle id from list_blocked.",
                        schema(Map.of("obstacle_id", prop("integer", "The obstacle's id.")), List.of("obstacle_id")),
                        this::listHelpers),

                write("add_goal", "Add a goal",
                        "Adds one goal under a dream. Ask the user before calling. The dream is its code, id or part of its title. "
                                + "To add goals as part of a timeline, use preview_plan_changes instead.",
                        schema(Map.ofEntries(
                                Map.entry("dream", prop("string", "Dream code such as D-001, its id, or part of its title.")),
                                Map.entry("title", prop("string", "The goal, as a result to reach.")),
                                Map.entry("description", prop("string", "Optional details.")),
                                Map.entry("success_criteria", prop("string", "Optional: how the user will know it is reached.")),
                                Map.entry("priority", enumProp("Default Medium.", names(Priority.values()))),
                                Map.entry("letter_rank", McpArgs.rankProp()),
                                Map.entry("status", enumProp("Default NOT_STARTED.", names(WorkStatus.values()))),
                                Map.entry("schedule_mode", enumProp("How dates are planned. Default BOTTOM_UP.", names(ScheduleMode.values()))),
                                Map.entry("moonshot", prop("boolean", "A bold goal beyond the user's current reach.")),
                                Map.entry("moonshot_vision", prop("string", "Optional: the moonshot picture.")),
                                Map.entry("vision_area", prop("string", "Optional life area (VA-). Default: the dream's.")),
                                Map.entry("start_date", prop("string", "Optional " + DATE)),
                                Map.entry("target_date", prop("string", "Optional " + DATE))), List.of("dream", "title")),
                        this::addGoal),
                write("add_step", "Add steps",
                        "Adds one or more steps (at most 20) under a goal, after its current steps. Ask the user before calling.",
                        schema(Map.of("goal", prop("string", "Goal code such as G-003, or its id."),
                                "steps", McpArgs.arrayProp("The steps in order.", MAX_WRITE_ITEMS,
                                        schema(Map.ofEntries(Map.entry("title", prop("string", "The step.")),
                                                Map.entry("description", prop("string", "Optional details.")),
                                                Map.entry("owner", prop("string", "Optional. Defaults to the user.")),
                                                Map.entry("priority", enumProp("Default Medium.", names(Priority.values()))),
                                                Map.entry("complex", prop("boolean", "true when it needs several tasks.")),
                                                Map.entry("estimated_hours", prop("number", "Optional hours planned.")),
                                                Map.entry("resources", prop("string", "Optional: people, tools and money it needs.")),
                                                Map.entry("starts_after", prop("string", "Optional: the step of this goal it starts after.")),
                                                Map.entry("gap_kind", enumProp("Optional: what the user does not have yet.",
                                                        names(ObstacleType.values()))),
                                                Map.entry("start_date", prop("string", "Optional " + DATE)),
                                                Map.entry("target_date", prop("string", "Optional " + DATE))), List.of("title")))),
                                List.of("goal", "steps")),
                        this::addSteps),
                write("add_task", "Add a task",
                        "Adds one task under a step. A task needs a due date. Ask the user before calling.",
                        schema(Map.ofEntries(Map.entry("step", prop("string", "Step code such as S-007, or its id.")),
                                Map.entry("title", prop("string", "A small action.")),
                                Map.entry("due_date", prop("string", DATE)),
                                Map.entry("start_date", prop("string", "Optional " + DATE)),
                                Map.entry("owner", prop("string", "Optional. Defaults to the user.")),
                                Map.entry("priority", enumProp("Default Medium.", names(Priority.values()))),
                                Map.entry("letter_rank", McpArgs.rankProp()),
                                Map.entry("status", enumProp("Default NOT_STARTED.", names(WorkStatus.values()))),
                                Map.entry("blocker_reason", prop("string", "What is blocking it. Needed for BLOCKED.")),
                                Map.entry("estimated_hours", prop("number", "Optional hours planned.")),
                                Map.entry("planned_week", prop("string", "Optional: any day of the week to do it in, " + DATE)),
                                Map.entry("description", prop("string", "Optional details.")),
                                Map.entry("next_action", prop("string", "Optional: the very next thing to do.")),
                                Map.entry("energy", enumProp("Optional energy demand, counted in the dashboard's Energy budget.",
                                        names(EnergyDemand.values())))),
                                List.of("step", "title", "due_date")),
                        this::addTask),
                write("update_task", "Update a task",
                        "Changes any of a task's fields: title, description, owner, priority, letter rank, status, progress, start date, "
                                + "due date, planned week, hours, next action and energy. Only the fields sent change. Blocked needs blocker_reason. Ask the user before calling. "
                                + "For more than 3 items, use preview_plan_changes.",
                        schema(Map.ofEntries(
                                Map.entry("task", prop("string", "Task code such as T-004, or its id.")),
                                Map.entry("title", prop("string", "New title.")),
                                Map.entry("description", prop("string", "New details; \"\" clears them.")),
                                Map.entry("owner", prop("string", "Who does it.")),
                                Map.entry("priority", enumProp("New priority.", names(Priority.values()))),
                                Map.entry("status", enumProp("New status.", names(WorkStatus.values()))),
                                Map.entry("letter_rank", McpArgs.rankProp()),
                                Map.entry("planned_week", prop("string", "Any day of the week to do it in, " + DATE + " \"\" clears it.")),
                                Map.entry("progress", prop("number", "Progress 0 to 100.")),
                                Map.entry("start_date", prop("string", "New start date, " + DATE + " \"\" clears it.")),
                                Map.entry("due_date", prop("string", "New due date, " + DATE)),
                                Map.entry("estimated_hours", prop("number", "Hours planned.")),
                                Map.entry("actual_hours", prop("number", "Hours spent.")),
                                Map.entry("next_action", prop("string", "The very next thing to do.")),
                                Map.entry("energy", enumProp("Energy demand, counted in the dashboard's Energy budget.",
                                        names(EnergyDemand.values()))),
                                Map.entry("blocker_reason", prop("string", "What is blocking it. Needed for BLOCKED.")),
                                Map.entry("note", prop("string", "Optional: what changed, when it leaves Blocked."))), List.of("task")),
                        this::updateTask),
                write("update_step_status", "Change a step's status",
                        "Changes one step's status only. To change other step fields, use update_step. Ask the user before calling.",
                        schema(Map.of("step", prop("string", "Step code such as S-007, or its id."),
                                "status", enumProp("New status.", names(WorkStatus.values()))), List.of("step", "status")),
                        this::updateStepStatus),
                write("add_obstacle", "Add an obstacle",
                        "Records what blocks a step or task (give one of them), with its type. Ask the user before calling.",
                        schema(Map.ofEntries(Map.entry("step", prop("string", "Step code or id the obstacle is on.")),
                                Map.entry("task", prop("string", "Task code or id the obstacle is on.")),
                                Map.entry("title", prop("string", "The obstacle in a few words.")),
                                Map.entry("type", enumProp("What is missing.", names(ObstacleType.values()))),
                                Map.entry("severity", enumProp("Default Medium.", names(Severity.values()))),
                                Map.entry("letter_rank", McpArgs.rankProp()),
                                Map.entry("description", prop("string", "Optional details.")),
                                Map.entry("root_cause", prop("string", "Optional: why it happens.")),
                                Map.entry("creative_alternatives", prop("string", "Optional: other ways around it.")),
                                Map.entry("solution", prop("string", "Optional: a first idea to remove it."))), List.of("title", "type")),
                        this::addObstacle),
                write("add_to_today", "Add to today's focus",
                        "Puts steps or tasks into today's Focus, which holds at most three. Ask the user before calling.",
                        schema(Map.of("items", McpArgs.arrayProp("Step or task codes, such as T-004 or S-007.", MAX_FOCUS,
                                Map.of("type", "string"))), List.of("items")),
                        this::addToToday));
    }

    // ----------------------------------------------------------------- read tools

    private Object getToday(JsonNode args) {
        LocalDate date = optionalDate(args, "date");
        if (date == null) {
            date = support.today();
        }
        DailyPlanResponse plan = dailyPlan.planFor(date, support.zoneName());
        DailyPlanResponse.Groups groups = plan.groups();
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("date", plan.date().toString());
        // V74 (FR-74-51): the next open dream step comes first, as on Today in the app.
        answer.put("next_dream_step", dailyLog.nextDreamStep());
        if (groups != null) {
            answer.put("focus", support.planItems(groups.focus()));
            answer.put("stuck", support.planItems(groups.stuck()));
            answer.put("waiting", support.planItems(groups.waiting()));
            answer.put("in_progress", support.planItems(groups.inProgress()));
            answer.put("coming_up", support.planItems(groups.comingUp()));
        }
        answer.put("late", support.planItems(plan.late()));
        answer.put("due_today", support.planItems(plan.dueToday()));
        answer.put("open_in_vms", support.frontendUrl() + "/today");
        return answer;
    }

    private Object listDreams(JsonNode args) {
        boolean archived = args.path("include_archived").asBoolean(false);
        List<VisionAreaResponse> allAreas = areas.listVisionAreas(ArchiveFilter.of(archived));
        Map<Long, String> areaCodes = new LinkedHashMap<>();
        allAreas.forEach(area -> areaCodes.put(area.id(), area.code()));
        List<DreamResponse> all = dreams.listDreams(ArchiveFilter.of(archived));
        Map<String, Object> answer = capped("dreams", all.stream().map(dream -> {
            Map<String, Object> item = support.dreamSummary(dream);
            item.put("vision_area", areaCodes.get(dream.visionAreaId()));
            return item;
        }).toList());
        answer.put("vision_areas", allAreas.stream().map(area -> support.summary(McpKind.AREA, area)).toList());
        return answer;
    }

    private Object getPlan(JsonNode args) {
        DreamResponse dream = support.resolveDream(requiredText(args, "dream"));
        List<GoalResponse> dreamGoals = goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(goal -> dream.id().equals(goal.dreamId()))
                .sorted(Comparator.comparing(GoalResponse::sortOrder, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        List<VisionStepResponse> allSteps = steps.listSteps(ArchiveFilter.ACTIVE_ONLY);
        List<TaskItemResponse> allTasks = tasks.listTasks(ArchiveFilter.ACTIVE_ONLY);
        int[] nodes = {0};
        List<Map<String, Object>> goalNodes = new ArrayList<>();
        for (GoalResponse goal : dreamGoals) {
            Map<String, Object> goalNode = support.goalSummary(goal);
            List<Map<String, Object>> stepNodes = new ArrayList<>();
            allSteps.stream().filter(step -> goal.id().equals(step.goalId()))
                    .sorted(Comparator.comparing(VisionStepResponse::sequenceNumber, Comparator.nullsLast(Comparator.naturalOrder())))
                    .forEach(step -> {
                        if (nodes[0]++ >= MAX_TREE_NODES) {
                            return;
                        }
                        Map<String, Object> stepNode = support.stepSummary(step);
                        List<Map<String, Object>> taskNodes = allTasks.stream()
                                .filter(task -> step.id().equals(task.stepId()))
                                .limit(Math.max(0, MAX_TREE_NODES - nodes[0]))
                                .map(support::taskSummary).toList();
                        nodes[0] += taskNodes.size();
                        stepNode.put("tasks", taskNodes);
                        stepNodes.add(stepNode);
                    });
            goalNode.put("steps", stepNodes);
            goalNodes.add(goalNode);
        }
        Map<String, Object> answer = support.dreamSummary(dream);
        answer.put("goals", goalNodes);
        if (nodes[0] > MAX_TREE_NODES) {
            answer.put("note", "This plan is large; only part is shown. Use get_item or find_items for the rest.");
        }
        return answer;
    }

    /** Fields of a catalogue record that name it, in the order they are tried. */
    static final List<String> NAME_FIELDS = List.of("title", "name", "reference", "ownWords", "subject", "description", "whatSaid",
            "blocker", "label");
    static final int MAX_FOUND = 25;

    /** V74 (FR-74-08): every kind the connection may read, by name; reflections only with their permission. */
    private Object findItems(JsonNode args) {
        String query = requiredText(args, "query").toLowerCase(Locale.ROOT);
        String kind = optionalText(args, "kind");
        String only = kind == null ? null : kind.strip().toLowerCase(Locale.ROOT).replace(' ', '_');
        Predicate<String> matches = title -> title != null && title.toLowerCase(Locale.ROOT).contains(query);
        List<Map<String, Object>> found = new ArrayList<>();
        if (wanted(only, "vision_area")) {
            areas.listVisionAreas(ArchiveFilter.ACTIVE_ONLY).stream().filter(area -> matches.test(area.name()))
                    .map(area -> support.summary(McpKind.AREA, area)).forEach(found::add);
        }
        if (wanted(only, "dream")) {
            dreams.listDreams(ArchiveFilter.ACTIVE_ONLY).stream().filter(dream -> matches.test(dream.title()))
                    .map(support::dreamSummary).forEach(found::add);
        }
        if (wanted(only, "goal")) {
            goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream().filter(goal -> matches.test(goal.title()))
                    .map(support::goalSummary).forEach(found::add);
        }
        if (wanted(only, "step")) {
            steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream().filter(step -> matches.test(step.title()))
                    .map(support::stepSummary).forEach(found::add);
        }
        if (wanted(only, "task")) {
            tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream().filter(task -> matches.test(task.title()))
                    .map(support::taskSummary).forEach(found::add);
        }
        for (McpCatalogKind each : catalog.all()) {
            if (found.size() >= MAX_FOUND) {
                break;
            }
            if (!wanted(only, each.name()) || !catalog.visible(each) || PLAN_STORES.contains(each.store())
                    || each.key() != McpCatalogKind.Key.ID) {
                continue;
            }
            try {
                for (Object record : each.list().apply(new McpCatalogKind.Query(null, false))) {
                    Map<String, Object> view = catalog.view(each, record);
                    String name = nameOf(view);
                    if (matches.test(name)) {
                        Map<String, Object> row = new LinkedHashMap<>();
                        row.put("kind", each.name());
                        row.put("id", view.get("id"));
                        Object code = view.containsKey("code") ? view.get("code") : view.get("reference_code");
                        if (code != null) {
                            row.put("code", code);
                        }
                        row.put("name", name);
                        found.add(row);
                    }
                }
            } catch (McpToolException | org.springframework.dao.DataAccessException skipped) {
                // A kind that cannot be listed this way is left out of the search.
            }
        }
        if (only != null && found.isEmpty() && !isKnown(only)) {
            throw new McpToolException("Unknown kind \"" + kind + "\". Use a plan kind (vision_area, dream, goal, step, task) "
                    + "or one from describe_kinds.");
        }
        return capped("items", found.stream().limit(MAX_FOUND).toList());
    }

    /** The catalogue's read views of plan kinds: their plan tools already search them. */
    static final java.util.Set<String> PLAN_STORES = java.util.Set.of("PLANTASK", "PLANSTEP", "PLANAREA");

    private static boolean wanted(String only, String kind) {
        return only == null || only.equals(kind);
    }

    private boolean isKnown(String kind) {
        return List.of("vision_area", "dream", "goal", "step", "task").contains(kind)
                || catalog.all().stream().anyMatch(each -> each.name().equals(kind));
    }

    private static String nameOf(Map<String, Object> view) {
        for (String field : NAME_FIELDS) {
            Object value = view.get(McpSupport.snake(field));
            String text = value instanceof JsonNode node ? (node.isString() ? node.asString("") : null) : (value == null ? null : value.toString());
            if (text != null && !text.isBlank()) {
                return text;
            }
        }
        return null;
    }

    private Object listBlocked(JsonNode args) {
        List<ObstacleResponse> open = obstacles.listObstacles(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(obstacle -> obstacle.status() == ObstacleStatus.OPEN || obstacle.status() == ObstacleStatus.IN_PROGRESS)
                .toList();
        List<Map<String, Object>> found = new ArrayList<>();
        steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream().filter(step -> step.status() == WorkStatus.BLOCKED)
                .forEach(step -> {
                    Map<String, Object> item = support.stepSummary(step);
                    item.put("obstacles", obstacleSummaries(open, obstacle -> step.id().equals(obstacle.relatedStepId())));
                    found.add(item);
                });
        tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream().filter(task -> task.status() == WorkStatus.BLOCKED)
                .forEach(task -> {
                    Map<String, Object> item = support.taskSummary(task);
                    item.put("obstacles", obstacleSummaries(open, obstacle -> task.id().equals(obstacle.relatedTaskId())));
                    found.add(item);
                });
        return capped("blocked", found);
    }

    private List<Map<String, Object>> obstacleSummaries(List<ObstacleResponse> open, Predicate<ObstacleResponse> on) {
        return open.stream().filter(on).map(support::obstacleSummary).toList();
    }

    private Object listLate(JsonNode args) {
        LocalDate today = support.today();
        List<Map<String, Object>> found = new ArrayList<>();
        steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(step -> step.targetDate() != null && step.targetDate().isBefore(today) && step.status() != WorkStatus.COMPLETED)
                .map(support::stepSummary).forEach(found::add);
        tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(task -> task.dueDate() != null && task.dueDate().isBefore(today) && task.status() != WorkStatus.COMPLETED)
                .sorted(Comparator.comparing(TaskItemResponse::dueDate))
                .map(support::taskSummary).forEach(found::add);
        return capped("late", found);
    }

    /** V147 (FR-147-03): every field Claude may read, with the parent. */
    private Object getItem(JsonNode args) {
        return details.byCode(requiredText(args, "code"));
    }

    private Object listHelpers(JsonNode args) {
        ObstacleResponse obstacle = obstacles.getObstacle(requiredLong(args, "obstacle_id"));
        Map<String, Object> answer = support.obstacleSummary(obstacle);
        answer.put("helpers", obstacle.helpers().stream().map(support::helperLinkSummary).toList());
        return answer;
    }

    // ---------------------------------------------------------------- write tools

    private Object addGoal(JsonNode args) {
        DreamResponse dream = support.resolveDream(requiredText(args, "dream"));
        LocalDate start = optionalDate(args, "start_date");
        LocalDate target = optionalDate(args, "target_date");
        PlanDates.requireStartNotAfterTarget(start, target);
        GoalRequest request = new GoalRequest(dream.id(), requiredText(args, "title"), optionalText(args, "description"),
                optionalText(args, "success_criteria"), McpSupport.priority(args), McpArgs.letterRank(args, "letter_rank"), target,
                Objects.requireNonNullElse(optionalEnum(args, "status", WorkStatus.class), WorkStatus.NOT_STARTED),
                Boolean.TRUE.equals(McpArgs.optionalBoolean(args, "moonshot")), optionalText(args, "moonshot_vision"),
                Objects.requireNonNullElse(optionalEnum(args, "schedule_mode", ScheduleMode.class), ScheduleMode.BOTTOM_UP),
                support.areaId(args), start);
        GoalResponse goal = goals.createGoal(support.valid(request));
        support.recordAdded("add_goal", McpKind.GOAL, goal);
        return Map.of("added", support.goalSummary(goal));
    }

    private Object addSteps(JsonNode args) {
        GoalResponse goal = support.resolveGoal(requiredText(args, "goal"));
        JsonNode list = args.path("steps");
        if (!list.isArray() || list.isEmpty()) {
            throw new McpToolException("Give at least one step.");
        }
        if (list.size() > MAX_WRITE_ITEMS) {
            throw new McpToolException("At most " + MAX_WRITE_ITEMS + " steps at once. Add them in smaller parts.");
        }
        int next = steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(step -> goal.id().equals(step.goalId()))
                .mapToInt(step -> step.sequenceNumber() == null ? 0 : step.sequenceNumber())
                .max().orElse(0) + 1;
        List<Map<String, Object>> added = new ArrayList<>();
        for (JsonNode item : list) {
            String owner = Objects.requireNonNullElse(optionalText(item, "owner"), support.defaultOwner());
            String after = optionalText(item, "starts_after");
            VisionStepRequest request = new VisionStepRequest(goal.id(), requiredText(item, "title"), optionalText(item, "description"),
                    owner, next++, Boolean.TRUE.equals(McpArgs.optionalBoolean(item, "complex")), McpSupport.priority(item),
                    optionalDate(item, "target_date"), WorkStatus.NOT_STARTED, optionalText(item, "resources"),
                    optionalNumber(item, "estimated_hours"), after == null ? null : support.resolveStep(after).id(),
                    text(optionalEnum(item, "gap_kind", ObstacleType.class)), optionalDate(item, "start_date"));
            VisionStepResponse step = steps.createStep(support.valid(request));
            support.recordAdded("add_step", McpKind.STEP, step);
            added.add(support.stepSummary(step));
        }
        return Map.of("added", added);
    }

    private Object addTask(JsonNode args) {
        VisionStepResponse step = support.resolveStep(requiredText(args, "step"));
        LocalDate due = optionalDate(args, "due_date");
        if (due == null) {
            throw new McpToolException("A task needs a due date. Ask the user when it is due.");
        }
        String owner = Objects.requireNonNullElse(optionalText(args, "owner"), support.defaultOwner());
        WorkStatus status = Objects.requireNonNullElse(optionalEnum(args, "status", WorkStatus.class), WorkStatus.NOT_STARTED);
        String blockerReason = optionalText(args, "blocker_reason");
        if (status == WorkStatus.BLOCKED && blockerReason == null) {
            throw new McpToolException(BLOCKED_NEEDS_REASON);
        }
        TaskItemRequest request = new TaskItemRequest(step.id(), requiredText(args, "title"), optionalText(args, "description"),
                owner, McpSupport.priority(args), McpArgs.letterRank(args, "letter_rank"), optionalDate(args, "start_date"), due, status,
                status == WorkStatus.COMPLETED ? BigDecimal.valueOf(100) : BigDecimal.ZERO, optionalNumber(args, "estimated_hours"), null,
                status == WorkStatus.BLOCKED ? blockerReason : null, optionalText(args, "next_action"),
                optionalEnum(args, "energy", EnergyDemand.class), null, text(optionalDate(args, "planned_week")));
        TaskItemResponse task = tasks.createTask(support.valid(request));
        support.recordAdded("add_task", McpKind.TASK, task);
        return Map.of("added", support.taskSummary(task));
    }

    private Object updateTask(JsonNode args) {
        TaskItemResponse task = support.resolveTask(requiredText(args, "task"));
        WorkStatus status = optionalEnum(args, "status", WorkStatus.class);
        String blockerReason = optionalText(args, "blocker_reason");
        boolean toBlocked = status == WorkStatus.BLOCKED && task.status() != WorkStatus.BLOCKED;
        if (toBlocked && blockerReason == null) {
            throw new McpToolException(BLOCKED_NEEDS_REASON);
        }
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "title", "title", a -> optionalText(a, "title"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "owner", "owner", a -> optionalText(a, "owner"));
        McpSupport.put(changes, args, "priority", "priority", a -> optionalEnum(a, "priority", Priority.class));
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> McpArgs.letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "planned_week", "plannedWeek", a -> text(optionalDate(a, "planned_week")));
        McpSupport.put(changes, args, "progress", "progressPercent", a -> optionalNumber(a, "progress"));
        McpSupport.put(changes, args, "start_date", "startDate", a -> optionalDate(a, "start_date"));
        McpSupport.put(changes, args, "estimated_hours", "estimatedHours", a -> optionalNumber(a, "estimated_hours"));
        McpSupport.put(changes, args, "actual_hours", "actualHours", a -> optionalNumber(a, "actual_hours"));
        McpSupport.put(changes, args, "next_action", "nextAction", a -> optionalText(a, "next_action"));
        McpSupport.put(changes, args, "energy", "energyDemand", a -> optionalEnum(a, "energy", EnergyDemand.class));
        LocalDate due = optionalDate(args, "due_date");
        if (due != null) {
            changes.put("dueDate", due);
        }
        WorkStatus newStatus = status == null || toBlocked ? task.status() : status;
        changes.put("status", newStatus);
        changes.put("blockerReason", newStatus == WorkStatus.BLOCKED
                ? Objects.requireNonNullElse(blockerReason, task.blockerReason()) : null);
        changes.put("changeNote", optionalText(args, "note"));
        TaskItemRequest request = support.valid(support.merge().merge(task, TaskItemRequest.class, changes));
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.dueDate());
        TaskItemResponse updated = tasks.updateTask(task.id(), request);
        if (toBlocked) {
            updated = tasks.blockTask(task.id(), blockerReason);
        }
        McpRecordMerge.Diff diff = support.merge().diff(task, updated, McpRecordMerge.fields(TaskItemRequest.class));
        if (!diff.isEmpty()) {
            support.recordChange("update_task", McpKind.TASK.name(), updated.id(), updated.code(), "updated", diff, null);
        }
        return support.editAnswer(McpKind.TASK, new McpSupport.Edit(updated, diff));
    }

    private Object updateStepStatus(JsonNode args) {
        VisionStepResponse step = support.resolveStep(requiredText(args, "step"));
        WorkStatus status = optionalEnum(args, "status", WorkStatus.class);
        if (status == null) {
            throw new McpToolException("Give the new status.");
        }
        VisionStepResponse updated = steps.updateStepStatus(step.id(), status, ProgressOverride.NONE);
        McpRecordMerge.Diff diff = support.merge().diff(step, updated, List.of("status"));
        support.recordChange("update_step_status", McpKind.STEP.name(), updated.id(), updated.code(), "updated", diff, null);
        return Map.of("updated", support.stepSummary(updated));
    }

    private Object addObstacle(JsonNode args) {
        String stepRef = optionalText(args, "step");
        String taskRef = optionalText(args, "task");
        if ((stepRef == null) == (taskRef == null)) {
            throw new McpToolException("Put the obstacle on one step or one task: give step or task, not both.");
        }
        Long stepId = stepRef == null ? null : support.resolveStep(stepRef).id();
        Long taskId = taskRef == null ? null : support.resolveTask(taskRef).id();
        ObstacleType type = optionalEnum(args, "type", ObstacleType.class);
        Severity severity = Objects.requireNonNullElse(optionalEnum(args, "severity", Severity.class), Severity.MEDIUM);
        ObstacleRequest request = new ObstacleRequest(null, null, stepId, taskId, requiredText(args, "title"),
                optionalText(args, "description"), type, severity, McpArgs.letterRank(args, "letter_rank"),
                optionalText(args, "solution"), optionalText(args, "root_cause"), optionalText(args, "creative_alternatives"),
                null, null, null, null, null, null, null, null,
                null, null, null, null,
                null, null, null,
                List.of(), ObstacleStatus.OPEN);
        ObstacleResponse obstacle = obstacles.createObstacle(support.valid(request));
        support.recordAdded("add_obstacle", McpKind.OBSTACLE, obstacle);
        return Map.of("added", support.obstacleSummary(obstacle));
    }

    private Object addToToday(JsonNode args) {
        JsonNode list = args.path("items");
        if (!list.isArray() || list.isEmpty()) {
            throw new McpToolException("Give at least one step or task code.");
        }
        LocalDate date = support.today();
        DailyPlanResponse plan = dailyPlan.planFor(date, support.zoneName());
        List<DailyPlanResponse.ItemRef> focus = new ArrayList<>();
        if (plan.groups() != null) {
            plan.groups().focus().forEach(item -> focus.add(new DailyPlanResponse.ItemRef(item.kind(), item.id(), null)));
        }
        List<Map<String, Object>> added = new ArrayList<>();
        for (JsonNode node : list) {
            String code = node.asString("").strip().toUpperCase(Locale.ROOT);
            DailyPlanResponse.ItemRef ref;
            Map<String, Object> summary;
            if (code.startsWith("T-")) {
                TaskItemResponse task = support.resolveTask(code);
                ref = new DailyPlanResponse.ItemRef(DailyPlanResponse.Kind.TASK, task.id(), null);
                summary = support.taskSummary(task);
            } else if (code.startsWith("S-")) {
                VisionStepResponse step = support.resolveStep(code);
                ref = new DailyPlanResponse.ItemRef(DailyPlanResponse.Kind.STEP, step.id(), null);
                summary = support.stepSummary(step);
            } else {
                throw new McpToolException("Only steps (S-) and tasks (T-) go into today's focus.");
            }
            boolean already = focus.stream().anyMatch(existing -> existing.kind() == ref.kind() && existing.id().equals(ref.id()));
            if (!already) {
                focus.add(ref);
                added.add(summary);
            }
        }
        if (focus.size() > MAX_FOCUS) {
            throw new McpToolException("Today's focus holds at most three items, and it would hold " + focus.size()
                    + ". Ask the user which to keep.");
        }
        dailyPlan.saveFocus(date, focus);
        for (DailyPlanResponse.ItemRef ref : focus) {
            if (added.stream().anyMatch(item -> ref.id().equals(item.get("id")) && ref.kind().name().equals(item.get("kind")))) {
                support.recordChange("add_to_today", ref.kind().name(), ref.id(), null, "focused", null, null);
            }
        }
        return Map.of("added", added, "focus_count", focus.size(), "open_in_vms", support.frontendUrl() + "/today");
    }
}
