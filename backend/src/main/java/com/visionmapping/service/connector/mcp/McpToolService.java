package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.ObstacleHelperLinkResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.DailyPlanService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.connector.ConnectorProperties;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ProgressOverride;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Stream;
import org.springframework.lang.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V72 (FR-72-12 to FR-72-19): the tools Claude can call on the user's plan.
 *
 * <p>Every tool runs as the signed-in user through the same services as the
 * REST API, so the same ownership checks and business rules apply (FR-72-16,
 * BR-72-01). Read tools answer short summaries: codes, titles, status, dates,
 * progress and a link (FR-72-13). Write tools add or change, never delete or
 * archive (FR-72-17), and each change is written to the "via Claude" history
 * (FR-72-18). Private logs are never read here (BR-72-04), and obstacles are
 * answered without their conflict and criticism fields.
 */
@Service
public class McpToolService {

    static final int MAX_LIST = 50;
    static final int MAX_WRITE_ITEMS = 20;
    static final int MAX_FOCUS = 3;
    static final int MAX_TREE_NODES = 300;
    static final String BLOCKED_NEEDS_REASON = "A blocked task needs a reason. Ask the user what is blocking it.";

    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final ObstacleService obstacles;
    private final DailyPlanService dailyPlan;
    private final EntityLookup lookup;
    private final ConnectorProperties properties;
    private final ConnectorChangeRepository changes;
    private final Validator validator;
    private final Clock clock;
    private final Map<String, McpTool> tools;

    public McpToolService(DreamService dreams, GoalService goals, VisionStepService steps, TaskItemService tasks,
                          ObstacleService obstacles, DailyPlanService dailyPlan, EntityLookup lookup,
                          ConnectorProperties properties, ConnectorChangeRepository changes, Validator validator,
                          Clock clock) {
        this.dreams = dreams;
        this.goals = goals;
        this.steps = steps;
        this.tasks = tasks;
        this.obstacles = obstacles;
        this.dailyPlan = dailyPlan;
        this.lookup = lookup;
        this.properties = properties;
        this.changes = changes;
        this.validator = validator;
        this.clock = clock;
        this.tools = buildTools();
    }

    /** Every tool, in the order Claude sees them. */
    public List<McpTool> all() {
        return List.copyOf(tools.values());
    }

    @Nullable
    public McpTool find(String name) {
        return name == null ? null : tools.get(name);
    }

    /**
     * Runs one tool in one transaction: a refused write changes nothing.
     * Business-rule errors pass through for the caller to answer as tool errors.
     */
    @Transactional
    public Object call(McpTool tool, JsonNode arguments) {
        return tool.handler().apply(arguments == null || arguments.isNull() ? com.fasterxml.jackson.databind.node.NullNode.getInstance() : arguments);
    }

    // ------------------------------------------------------------------ catalogue

    private Map<String, McpTool> buildTools() {
        Map<String, McpTool> map = new LinkedHashMap<>();
        add(map, read("get_today", "Today",
                "What the user should work on today: Focus (up to three), Stuck, Waiting, In progress, Coming up, Late and Due today. "
                        + "Use it when the user asks what to do now or how today looks.",
                schema(Map.of("date", prop("string", "Optional day as YYYY-MM-DD. Defaults to today in the user's time zone.")), List.of()),
                this::getToday));
        add(map, read("list_dreams", "List dreams",
                "The user's dreams with code, status, target date and progress. Use it first to find which dream the user means.",
                schema(Map.of("include_archived", prop("boolean", "Also list archived dreams. Default false.")), List.of()),
                this::listDreams));
        add(map, read("get_plan", "Plan of one dream",
                "One dream's goals, steps and tasks with status, dates and progress. Give the dream code (D-001), id or part of its title.",
                schema(Map.of("dream", prop("string", "Dream code such as D-001, its id, or part of its title.")), List.of("dream")),
                this::getPlan));
        add(map, read("find_items", "Find goals, steps and tasks",
                "Searches the titles of the user's goals, steps and tasks. Use it to find the code of an item the user names.",
                schema(Map.of("query", prop("string", "Words to look for in titles."),
                        "kind", enumProp("Limit to one kind.", List.of("goal", "step", "task"))), List.of("query")),
                this::findItems));
        add(map, read("list_blocked", "Blocked work",
                "Blocked tasks and steps with the blocker reason and the open obstacles on them. Use it when the user is stuck.",
                schema(Map.of(), List.of()), this::listBlocked));
        add(map, read("list_late", "Late work",
                "Tasks and steps whose due or target date has passed and that are not completed.",
                schema(Map.of(), List.of()), this::listLate));
        add(map, read("get_item", "One goal, step or task",
                "Details of one goal (G-), step (S-) or task (T-) by its code, with its parent and next action.",
                schema(Map.of("code", prop("string", "The item's code, such as T-004.")), List.of("code")),
                this::getItem));
        add(map, read("list_helpers_and_partners", "Helpers for an obstacle",
                "The helpers and partners linked to one obstacle, with their help status. Get the obstacle id from list_blocked.",
                schema(Map.of("obstacle_id", prop("integer", "The obstacle's id.")), List.of("obstacle_id")),
                this::listHelpers));

        add(map, write("add_goal", "Add a goal",
                "Adds one goal under a dream. Ask the user before calling. The dream is its code, id or part of its title.",
                schema(Map.of("dream", prop("string", "Dream code such as D-001, its id, or part of its title."),
                        "title", prop("string", "The goal, as a result to reach."),
                        "description", prop("string", "Optional details."),
                        "success_criteria", prop("string", "Optional: how the user will know it is reached."),
                        "priority", enumProp("Default Medium.", names(Priority.values())),
                        "target_date", prop("string", "Optional YYYY-MM-DD.")), List.of("dream", "title")),
                this::addGoal));
        add(map, write("add_step", "Add steps",
                "Adds one or more steps (at most 20) under a goal, after its current steps. Ask the user before calling.",
                schema(Map.of("goal", prop("string", "Goal code such as G-003, or its id."),
                        "steps", Map.of("type", "array", "minItems", 1, "maxItems", MAX_WRITE_ITEMS,
                                "description", "The steps in order.",
                                "items", schema(Map.of("title", prop("string", "The step."),
                                        "owner", prop("string", "Optional. Defaults to the user."),
                                        "target_date", prop("string", "Optional YYYY-MM-DD.")), List.of("title")))),
                        List.of("goal", "steps")),
                this::addSteps));
        add(map, write("add_task", "Add a task",
                "Adds one task under a step. A task needs a due date. Ask the user before calling.",
                schema(Map.of("step", prop("string", "Step code such as S-007, or its id."),
                        "title", prop("string", "A small action."),
                        "due_date", prop("string", "YYYY-MM-DD."),
                        "owner", prop("string", "Optional. Defaults to the user."),
                        "priority", enumProp("Default Medium.", names(Priority.values())),
                        "description", prop("string", "Optional details."),
                        "next_action", prop("string", "Optional: the very next thing to do.")),
                        List.of("step", "title", "due_date")),
                this::addTask));
        add(map, write("update_task", "Update a task",
                "Changes a task's status, progress, due date or next action. Blocked needs blocker_reason. Ask the user before calling.",
                schema(Map.of("task", prop("string", "Task code such as T-004, or its id."),
                        "status", enumProp("New status.", names(WorkStatus.values())),
                        "progress", prop("number", "Progress 0 to 100."),
                        "due_date", prop("string", "New due date, YYYY-MM-DD."),
                        "next_action", prop("string", "The very next thing to do."),
                        "blocker_reason", prop("string", "What is blocking it. Needed for BLOCKED."),
                        "note", prop("string", "Optional: what changed, when it leaves Blocked.")), List.of("task")),
                this::updateTask));
        add(map, write("update_step_status", "Change a step's status",
                "Changes one step's status. Ask the user before calling.",
                schema(Map.of("step", prop("string", "Step code such as S-007, or its id."),
                        "status", enumProp("New status.", names(WorkStatus.values()))), List.of("step", "status")),
                this::updateStepStatus));
        add(map, write("add_obstacle", "Add an obstacle",
                "Records what blocks a step or task (give one of them), with its type. Ask the user before calling.",
                schema(Map.of("step", prop("string", "Step code or id the obstacle is on."),
                        "task", prop("string", "Task code or id the obstacle is on."),
                        "title", prop("string", "The obstacle in a few words."),
                        "type", enumProp("What is missing.", names(ObstacleType.values())),
                        "severity", enumProp("Default Medium.", names(Severity.values())),
                        "description", prop("string", "Optional details."),
                        "solution", prop("string", "Optional: a first idea to remove it.")), List.of("title", "type")),
                this::addObstacle));
        add(map, write("add_to_today", "Add to today's focus",
                "Puts steps or tasks into today's Focus, which holds at most three. Ask the user before calling.",
                schema(Map.of("items", Map.of("type", "array", "minItems", 1, "maxItems", MAX_FOCUS,
                        "description", "Step or task codes, such as T-004 or S-007.",
                        "items", Map.of("type", "string"))), List.of("items")),
                this::addToToday));
        return map;
    }

    private static void add(Map<String, McpTool> map, McpTool tool) {
        map.put(tool.name(), tool);
    }

    private static McpTool read(String name, String title, String description, Map<String, Object> schema,
                                Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, false, handler);
    }

    private static McpTool write(String name, String title, String description, Map<String, Object> schema,
                                 Function<JsonNode, Object> handler) {
        return new McpTool(name, title, description, schema, true, handler);
    }

    private static Map<String, Object> schema(Map<String, Object> properties, List<String> required) {
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", new java.util.TreeMap<>(properties));
        if (!required.isEmpty()) {
            schema.put("required", required);
        }
        schema.put("additionalProperties", false);
        return schema;
    }

    private static Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }

    private static Map<String, Object> enumProp(String description, List<String> values) {
        return Map.of("type", "string", "description", description, "enum", values);
    }

    private static List<String> names(Enum<?>[] values) {
        return Stream.of(values).map(Enum::name).toList();
    }

    // ----------------------------------------------------------------- read tools

    private Object getToday(JsonNode args) {
        LocalDate date = optionalDate(args, "date");
        if (date == null) {
            date = today();
        }
        DailyPlanResponse plan = dailyPlan.planFor(date, zoneName());
        DailyPlanResponse.Groups groups = plan.groups();
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("date", plan.date().toString());
        if (groups != null) {
            answer.put("focus", planItems(groups.focus()));
            answer.put("stuck", planItems(groups.stuck()));
            answer.put("waiting", planItems(groups.waiting()));
            answer.put("in_progress", planItems(groups.inProgress()));
            answer.put("coming_up", planItems(groups.comingUp()));
        }
        answer.put("late", planItems(plan.late()));
        answer.put("due_today", planItems(plan.dueToday()));
        answer.put("open_in_vms", properties.frontendUrl() + "/today");
        return answer;
    }

    private Object listDreams(JsonNode args) {
        boolean archived = args.path("include_archived").asBoolean(false);
        List<DreamResponse> all = dreams.listDreams(ArchiveFilter.of(archived));
        return capped("dreams", all.stream().map(this::dreamSummary).toList());
    }

    private Object getPlan(JsonNode args) {
        DreamResponse dream = resolveDream(requiredText(args, "dream"));
        List<GoalResponse> dreamGoals = goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(goal -> dream.id().equals(goal.dreamId()))
                .sorted(Comparator.comparing(GoalResponse::sortOrder, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        List<VisionStepResponse> allSteps = steps.listSteps(ArchiveFilter.ACTIVE_ONLY);
        List<TaskItemResponse> allTasks = tasks.listTasks(ArchiveFilter.ACTIVE_ONLY);
        int[] nodes = {0};
        List<Map<String, Object>> goalNodes = new ArrayList<>();
        for (GoalResponse goal : dreamGoals) {
            Map<String, Object> goalNode = goalSummary(goal);
            List<Map<String, Object>> stepNodes = new ArrayList<>();
            allSteps.stream().filter(step -> goal.id().equals(step.goalId()))
                    .sorted(Comparator.comparing(VisionStepResponse::sequenceNumber, Comparator.nullsLast(Comparator.naturalOrder())))
                    .forEach(step -> {
                        if (nodes[0]++ >= MAX_TREE_NODES) {
                            return;
                        }
                        Map<String, Object> stepNode = stepSummary(step);
                        List<Map<String, Object>> taskNodes = allTasks.stream()
                                .filter(task -> step.id().equals(task.stepId()))
                                .limit(Math.max(0, MAX_TREE_NODES - nodes[0]))
                                .map(this::taskSummary).toList();
                        nodes[0] += taskNodes.size();
                        stepNode.put("tasks", taskNodes);
                        stepNodes.add(stepNode);
                    });
            goalNode.put("steps", stepNodes);
            goalNodes.add(goalNode);
        }
        Map<String, Object> answer = dreamSummary(dream);
        answer.put("goals", goalNodes);
        if (nodes[0] > MAX_TREE_NODES) {
            answer.put("note", "This plan is large; only part is shown. Use get_item or find_items for the rest.");
        }
        return answer;
    }

    private Object findItems(JsonNode args) {
        String query = requiredText(args, "query").toLowerCase(Locale.ROOT);
        String kind = optionalText(args, "kind");
        Predicate<String> matches = title -> title != null && title.toLowerCase(Locale.ROOT).contains(query);
        List<Map<String, Object>> found = new ArrayList<>();
        if (kind == null || "goal".equals(kind)) {
            goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream().filter(goal -> matches.test(goal.title()))
                    .map(this::goalSummary).forEach(found::add);
        }
        if (kind == null || "step".equals(kind)) {
            steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream().filter(step -> matches.test(step.title()))
                    .map(this::stepSummary).forEach(found::add);
        }
        if (kind == null || "task".equals(kind)) {
            tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream().filter(task -> matches.test(task.title()))
                    .map(this::taskSummary).forEach(found::add);
        }
        return capped("items", found);
    }

    private Object listBlocked(JsonNode args) {
        List<ObstacleResponse> open = obstacles.listObstacles(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(obstacle -> obstacle.status() == ObstacleStatus.OPEN || obstacle.status() == ObstacleStatus.IN_PROGRESS)
                .toList();
        List<Map<String, Object>> found = new ArrayList<>();
        steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream().filter(step -> step.status() == WorkStatus.BLOCKED)
                .forEach(step -> {
                    Map<String, Object> item = stepSummary(step);
                    item.put("obstacles", obstacleSummaries(open, obstacle -> step.id().equals(obstacle.relatedStepId())));
                    found.add(item);
                });
        tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream().filter(task -> task.status() == WorkStatus.BLOCKED)
                .forEach(task -> {
                    Map<String, Object> item = taskSummary(task);
                    item.put("obstacles", obstacleSummaries(open, obstacle -> task.id().equals(obstacle.relatedTaskId())));
                    found.add(item);
                });
        return capped("blocked", found);
    }

    private Object listLate(JsonNode args) {
        LocalDate today = today();
        List<Map<String, Object>> found = new ArrayList<>();
        steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(step -> step.targetDate() != null && step.targetDate().isBefore(today) && step.status() != WorkStatus.COMPLETED)
                .map(this::stepSummary).forEach(found::add);
        tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(task -> task.dueDate() != null && task.dueDate().isBefore(today) && task.status() != WorkStatus.COMPLETED)
                .sorted(Comparator.comparing(TaskItemResponse::dueDate))
                .map(this::taskSummary).forEach(found::add);
        return capped("late", found);
    }

    private Object getItem(JsonNode args) {
        String code = requiredText(args, "code").toUpperCase(Locale.ROOT);
        if (code.startsWith("G-")) {
            GoalResponse goal = byCode(goals.listGoals(ArchiveFilter.INCLUDE_ARCHIVED), GoalResponse::code, code, "goal");
            Map<String, Object> item = goalSummary(goal);
            item.put("description", goal.description());
            item.put("success_criteria", goal.successCriteria());
            item.put("dream", dreamSummary(dreams.getDream(goal.dreamId())));
            return item;
        }
        if (code.startsWith("S-")) {
            VisionStepResponse step = byCode(steps.listSteps(ArchiveFilter.INCLUDE_ARCHIVED), VisionStepResponse::code, code, "step");
            Map<String, Object> item = stepSummary(step);
            item.put("description", step.description());
            item.put("goal", goalSummary(goals.getGoal(step.goalId())));
            return item;
        }
        if (code.startsWith("T-")) {
            TaskItemResponse task = byCode(tasks.listTasks(ArchiveFilter.INCLUDE_ARCHIVED), TaskItemResponse::code, code, "task");
            Map<String, Object> item = taskSummary(task);
            item.put("description", task.description());
            item.put("start_date", text(task.startDate()));
            item.put("estimated_hours", task.estimatedHours());
            item.put("step", stepSummary(steps.getStep(task.stepId())));
            return item;
        }
        if (code.startsWith("D-")) {
            return dreamSummary(resolveDream(code));
        }
        throw new McpToolException("Give a code that starts with D-, G-, S- or T-.");
    }

    private Object listHelpers(JsonNode args) {
        ObstacleResponse obstacle = obstacles.getObstacle(requiredLong(args, "obstacle_id"));
        Map<String, Object> answer = obstacleSummary(obstacle);
        answer.put("helpers", obstacle.helpers().stream().map(this::helperSummary).toList());
        return answer;
    }

    // ---------------------------------------------------------------- write tools

    private Object addGoal(JsonNode args) {
        DreamResponse dream = resolveDream(requiredText(args, "dream"));
        GoalRequest request = new GoalRequest(dream.id(), requiredText(args, "title"), optionalText(args, "description"),
                optionalText(args, "success_criteria"), priority(args), null, optionalDate(args, "target_date"),
                WorkStatus.NOT_STARTED, false, null, ScheduleMode.BOTTOM_UP);
        GoalResponse goal = goals.createGoal(valid(request));
        recordChange("add_goal", "GOAL", goal.id(), goal.code(), "added");
        return Map.of("added", goalSummary(goal));
    }

    private Object addSteps(JsonNode args) {
        GoalResponse goal = resolveGoal(requiredText(args, "goal"));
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
            String owner = Objects.requireNonNullElse(optionalText(item, "owner"), defaultOwner());
            VisionStepRequest request = new VisionStepRequest(goal.id(), requiredText(item, "title"), null, owner, next++,
                    false, Priority.MEDIUM, optionalDate(item, "target_date"), WorkStatus.NOT_STARTED, null, null, null);
            VisionStepResponse step = steps.createStep(valid(request));
            recordChange("add_step", "STEP", step.id(), step.code(), "added");
            added.add(stepSummary(step));
        }
        return Map.of("added", added);
    }

    private Object addTask(JsonNode args) {
        VisionStepResponse step = resolveStep(requiredText(args, "step"));
        LocalDate due = optionalDate(args, "due_date");
        if (due == null) {
            throw new McpToolException("A task needs a due date. Ask the user when it is due.");
        }
        String owner = Objects.requireNonNullElse(optionalText(args, "owner"), defaultOwner());
        TaskItemRequest request = new TaskItemRequest(step.id(), requiredText(args, "title"), optionalText(args, "description"),
                owner, priority(args), null, null, due, WorkStatus.NOT_STARTED, BigDecimal.ZERO, null, null, null,
                optionalText(args, "next_action"), null, null);
        TaskItemResponse task = tasks.createTask(valid(request));
        recordChange("add_task", "TASK", task.id(), task.code(), "added");
        return Map.of("added", taskSummary(task));
    }

    private Object updateTask(JsonNode args) {
        TaskItemResponse task = resolveTask(requiredText(args, "task"));
        WorkStatus status = optionalEnum(args, "status", WorkStatus.class);
        String blockerReason = optionalText(args, "blocker_reason");
        boolean toBlocked = status == WorkStatus.BLOCKED && task.status() != WorkStatus.BLOCKED;
        if (toBlocked && blockerReason == null) {
            throw new McpToolException(BLOCKED_NEEDS_REASON);
        }
        BigDecimal progress = args.hasNonNull("progress") ? args.get("progress").decimalValue() : task.progressPercent();
        LocalDate due = Objects.requireNonNullElse(optionalDate(args, "due_date"), task.dueDate());
        String nextAction = args.has("next_action") ? optionalText(args, "next_action") : task.nextAction();
        WorkStatus newStatus = status == null || toBlocked ? task.status() : status;
        String reason = newStatus == WorkStatus.BLOCKED ? Objects.requireNonNullElse(blockerReason, task.blockerReason()) : null;
        TaskItemRequest request = new TaskItemRequest(task.stepId(), task.title(), task.description(), task.owner(),
                task.priority(), task.letterRank(), task.startDate(), due, newStatus, progress, task.estimatedHours(),
                task.actualHours(), reason, nextAction, task.energyDemand(), optionalText(args, "note"));
        TaskItemResponse updated = tasks.updateTask(task.id(), valid(request));
        if (toBlocked) {
            updated = tasks.blockTask(task.id(), blockerReason);
        }
        recordChange("update_task", "TASK", updated.id(), updated.code(), "updated");
        return Map.of("updated", taskSummary(updated));
    }

    private Object updateStepStatus(JsonNode args) {
        VisionStepResponse step = resolveStep(requiredText(args, "step"));
        WorkStatus status = optionalEnum(args, "status", WorkStatus.class);
        if (status == null) {
            throw new McpToolException("Give the new status.");
        }
        VisionStepResponse updated = steps.updateStepStatus(step.id(), status, ProgressOverride.NONE);
        recordChange("update_step_status", "STEP", updated.id(), updated.code(), "updated");
        return Map.of("updated", stepSummary(updated));
    }

    private Object addObstacle(JsonNode args) {
        String stepRef = optionalText(args, "step");
        String taskRef = optionalText(args, "task");
        if ((stepRef == null) == (taskRef == null)) {
            throw new McpToolException("Put the obstacle on one step or one task: give step or task, not both.");
        }
        Long stepId = stepRef == null ? null : resolveStep(stepRef).id();
        Long taskId = taskRef == null ? null : resolveTask(taskRef).id();
        ObstacleType type = optionalEnum(args, "type", ObstacleType.class);
        Severity severity = Objects.requireNonNullElse(optionalEnum(args, "severity", Severity.class), Severity.MEDIUM);
        ObstacleRequest request = new ObstacleRequest(null, null, stepId, taskId, requiredText(args, "title"),
                optionalText(args, "description"), type, severity, null, optionalText(args, "solution"), null, null,
                null, null, null, null, null, null, null, null,
                null, null, null, null,
                null, null, null,
                List.of(), ObstacleStatus.OPEN);
        ObstacleResponse obstacle = obstacles.createObstacle(valid(request));
        recordChange("add_obstacle", "OBSTACLE", obstacle.id(), null, "added");
        return Map.of("added", obstacleSummary(obstacle));
    }

    private Object addToToday(JsonNode args) {
        JsonNode list = args.path("items");
        if (!list.isArray() || list.isEmpty()) {
            throw new McpToolException("Give at least one step or task code.");
        }
        LocalDate date = today();
        DailyPlanResponse plan = dailyPlan.planFor(date, zoneName());
        List<DailyPlanResponse.ItemRef> focus = new ArrayList<>();
        if (plan.groups() != null) {
            plan.groups().focus().forEach(item -> focus.add(new DailyPlanResponse.ItemRef(item.kind(), item.id(), null)));
        }
        List<Map<String, Object>> added = new ArrayList<>();
        for (JsonNode node : list) {
            String code = node.asText("").strip().toUpperCase(Locale.ROOT);
            DailyPlanResponse.ItemRef ref;
            Map<String, Object> summary;
            if (code.startsWith("T-")) {
                TaskItemResponse task = resolveTask(code);
                ref = new DailyPlanResponse.ItemRef(DailyPlanResponse.Kind.TASK, task.id(), null);
                summary = taskSummary(task);
            } else if (code.startsWith("S-")) {
                VisionStepResponse step = resolveStep(code);
                ref = new DailyPlanResponse.ItemRef(DailyPlanResponse.Kind.STEP, step.id(), null);
                summary = stepSummary(step);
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
                recordChange("add_to_today", ref.kind().name(), ref.id(), null, "focused");
            }
        }
        return Map.of("added", added, "focus_count", focus.size(), "open_in_vms", properties.frontendUrl() + "/today");
    }

    // -------------------------------------------------------------- resolving

    private DreamResponse resolveDream(String ref) {
        List<DreamResponse> all = dreams.listDreams(ArchiveFilter.ACTIVE_ONLY);
        String upper = ref.strip().toUpperCase(Locale.ROOT);
        Long id = parseId(ref);
        List<DreamResponse> found = all.stream()
                .filter(dream -> upper.equals(dream.code()) || (id != null && id.equals(dream.id())))
                .toList();
        if (found.isEmpty()) {
            String lower = ref.strip().toLowerCase(Locale.ROOT);
            found = all.stream().filter(dream -> dream.title() != null && dream.title().toLowerCase(Locale.ROOT).contains(lower)).toList();
        }
        if (found.size() == 1) {
            return found.get(0);
        }
        if (found.isEmpty()) {
            throw new McpToolException("No dream matches \"" + ref + "\". Use list_dreams to see the user's dreams.");
        }
        throw new McpToolException("More than one dream matches \"" + ref + "\": "
                + String.join(", ", found.stream().map(DreamResponse::code).toList()) + ". Use the code.");
    }

    private GoalResponse resolveGoal(String ref) {
        return resolve(goals.listGoals(ArchiveFilter.ACTIVE_ONLY), GoalResponse::code, GoalResponse::id, ref, "goal");
    }

    private VisionStepResponse resolveStep(String ref) {
        return resolve(steps.listSteps(ArchiveFilter.ACTIVE_ONLY), VisionStepResponse::code, VisionStepResponse::id, ref, "step");
    }

    private TaskItemResponse resolveTask(String ref) {
        return resolve(tasks.listTasks(ArchiveFilter.ACTIVE_ONLY), TaskItemResponse::code, TaskItemResponse::id, ref, "task");
    }

    private static <T> T resolve(List<T> all, Function<T, String> code, Function<T, Long> id, String ref, String label) {
        Long wanted = parseId(ref);
        String upper = ref.strip().toUpperCase(Locale.ROOT);
        return all.stream()
                .filter(item -> upper.equals(code.apply(item)) || (wanted != null && wanted.equals(id.apply(item))))
                .findFirst()
                .orElseThrow(() -> new McpToolException("No open " + label + " matches \"" + ref
                        + "\". Use find_items to look it up."));
    }

    private static <T> T byCode(List<T> all, Function<T, String> code, String wanted, String label) {
        return all.stream().filter(item -> wanted.equals(code.apply(item))).findFirst()
                .orElseThrow(() -> new McpToolException("No " + label + " has the code " + wanted + "."));
    }

    @Nullable
    private static Long parseId(String ref) {
        try {
            return Long.valueOf(ref.strip());
        } catch (NumberFormatException notNumber) {
            return null;
        }
    }

    // --------------------------------------------------------------- summaries

    private Map<String, Object> dreamSummary(DreamResponse dream) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "DREAM");
        item.put("id", dream.id());
        item.put("code", dream.code());
        item.put("title", dream.title());
        item.put("status", text(dream.status()));
        item.put("priority", text(dream.priority()));
        item.put("target_date", text(dream.targetDate()));
        item.put("progress", dream.progressPercent());
        if (dream.archived()) {
            item.put("archived", true);
        }
        item.put("link", properties.frontendUrl() + "/dreams/" + dream.id());
        return item;
    }

    private Map<String, Object> goalSummary(GoalResponse goal) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "GOAL");
        item.put("id", goal.id());
        item.put("code", goal.code());
        item.put("title", goal.title());
        item.put("status", text(goal.status()));
        item.put("priority", text(goal.priority()));
        item.put("target_date", text(goal.targetDate()));
        item.put("progress", goal.progressPercent());
        if (goal.archived()) {
            item.put("archived", true);
        }
        item.put("link", properties.frontendUrl() + "/goals/" + goal.id());
        return item;
    }

    private Map<String, Object> stepSummary(VisionStepResponse step) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "STEP");
        item.put("id", step.id());
        item.put("code", step.code());
        item.put("title", step.title());
        item.put("status", text(step.status()));
        item.put("owner", step.owner());
        item.put("target_date", text(step.targetDate()));
        item.put("progress", step.progressPercent());
        if (step.archived()) {
            item.put("archived", true);
        }
        item.put("link", properties.frontendUrl() + "/steps/" + step.id());
        return item;
    }

    private Map<String, Object> taskSummary(TaskItemResponse task) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "TASK");
        item.put("id", task.id());
        item.put("code", task.code());
        item.put("title", task.title());
        item.put("status", text(task.status()));
        item.put("owner", task.owner());
        item.put("priority", text(task.priority()));
        item.put("due_date", text(task.dueDate()));
        item.put("progress", task.progressPercent());
        if (task.blockerReason() != null && task.status() == WorkStatus.BLOCKED) {
            item.put("blocker_reason", task.blockerReason());
        }
        if (task.nextAction() != null) {
            item.put("next_action", task.nextAction());
        }
        if (task.archived()) {
            item.put("archived", true);
        }
        item.put("link", properties.frontendUrl() + "/tasks/" + task.id());
        return item;
    }

    private List<Map<String, Object>> planItems(@Nullable List<DailyPlanResponse.Item> items) {
        if (items == null) {
            return List.of();
        }
        return items.stream().limit(MAX_LIST).map(planItem -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("kind", planItem.kind().name());
            item.put("id", planItem.id());
            item.put("code", planItem.code());
            item.put("title", planItem.title());
            item.put("status", text(planItem.status()));
            item.put("due_date", text(planItem.dueDate()));
            item.put("overdue", planItem.overdue());
            item.put("dream", planItem.dreamTitle());
            if (planItem.details() != null && planItem.details().blockerReason() != null) {
                item.put("blocker_reason", planItem.details().blockerReason());
            }
            if (planItem.details() != null && planItem.details().nextAction() != null) {
                item.put("next_action", planItem.details().nextAction());
            }
            String path = planItem.kind() == DailyPlanResponse.Kind.TASK ? "/tasks/" : "/steps/";
            item.put("link", properties.frontendUrl() + path + planItem.id());
            return item;
        }).toList();
    }

    /** An obstacle without its conflict and criticism fields (BR-72-04). */
    private Map<String, Object> obstacleSummary(ObstacleResponse obstacle) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "OBSTACLE");
        item.put("id", obstacle.id());
        item.put("title", obstacle.title());
        item.put("type", text(obstacle.obstacleType()));
        item.put("severity", text(obstacle.severity()));
        item.put("status", text(obstacle.status()));
        if (obstacle.solution() != null) {
            item.put("solution", obstacle.solution());
        }
        item.put("helpers", obstacle.helpers().size());
        return item;
    }

    private List<Map<String, Object>> obstacleSummaries(List<ObstacleResponse> open, Predicate<ObstacleResponse> on) {
        return open.stream().filter(on).map(this::obstacleSummary).toList();
    }

    private Map<String, Object> helperSummary(ObstacleHelperLinkResponse helper) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("code", helper.code());
        item.put("name", helper.name());
        item.put("kind", text(helper.kind()));
        item.put("help_status", text(helper.helpStatus()));
        if (helper.note() != null) {
            item.put("note", helper.note());
        }
        if (helper.partnerId() != null) {
            item.put("partner", lookup.partner(helper.partnerId()).getName());
        }
        return item;
    }

    private static Map<String, Object> capped(String key, List<Map<String, Object>> items) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(key, items.size() > MAX_LIST ? items.subList(0, MAX_LIST) : items);
        answer.put("count", items.size());
        if (items.size() > MAX_LIST) {
            answer.put("note", "Only the first " + MAX_LIST + " of " + items.size() + " are shown. Narrow the request.");
        }
        return answer;
    }

    @Nullable
    private static String text(@Nullable Object value) {
        return value == null ? null : value.toString();
    }

    // ---------------------------------------------------------------- support

    private void recordChange(String tool, String kind, Long recordId, @Nullable String code, String action) {
        Long grantId = null;
        String appName = "Claude";
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof ConnectorAuthentication connector) {
            grantId = connector.access().grant().getId();
            appName = connector.access().grant().getClient().getName();
        }
        changes.save(ConnectorChange.builder()
                .userId(lookup.userId())
                .grantId(grantId)
                .appName(appName.length() <= 120 ? appName : appName.substring(0, 120))
                .tool(tool)
                .recordKind(kind)
                .recordId(recordId)
                .recordCode(code)
                .action(action)
                .changedAt(clock.instant())
                .build());
    }

    private <T> T valid(T request) {
        Set<ConstraintViolation<T>> violations = validator.validate(request);
        if (!violations.isEmpty()) {
            ConstraintViolation<T> first = violations.stream()
                    .min(Comparator.comparing(violation -> violation.getPropertyPath().toString())).orElseThrow();
            throw new McpToolException(first.getPropertyPath() + ": " + first.getMessage());
        }
        return request;
    }

    private String defaultOwner() {
        AppUser user = lookup.currentUser();
        return user.getFullName() == null || user.getFullName().isBlank() ? "Me" : user.getFullName();
    }

    @Nullable
    private String zoneName() {
        return lookup.currentUser().getReminderTimeZone();
    }

    private LocalDate today() {
        String zone = zoneName();
        try {
            return LocalDate.now(clock.withZone(zone == null || zone.isBlank() ? clock.getZone() : ZoneId.of(zone)));
        } catch (DateTimeException badZone) {
            return LocalDate.now(clock);
        }
    }

    private Priority priority(JsonNode args) {
        return Objects.requireNonNullElse(optionalEnum(args, "priority", Priority.class), Priority.MEDIUM);
    }

    private static String requiredText(JsonNode args, String name) {
        String value = optionalText(args, name);
        if (value == null) {
            throw new McpToolException("\"" + name + "\" is needed.");
        }
        return value;
    }

    @Nullable
    private static String optionalText(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node == null || node.isNull()) {
            return null;
        }
        String value = node.asText("").strip();
        return value.isEmpty() ? null : value;
    }

    private static Long requiredLong(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node != null && node.canConvertToLong()) {
            return node.asLong();
        }
        Long parsed = node == null ? null : parseId(node.asText(""));
        if (parsed == null) {
            throw new McpToolException("\"" + name + "\" must be a number.");
        }
        return parsed;
    }

    @Nullable
    private static LocalDate optionalDate(JsonNode args, String name) {
        String value = optionalText(args, name);
        if (value == null) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException notDate) {
            throw new McpToolException("\"" + name + "\" must be a date as YYYY-MM-DD.");
        }
    }

    @Nullable
    private static <E extends Enum<E>> E optionalEnum(JsonNode args, String name, Class<E> type) {
        String value = optionalText(args, name);
        if (value == null) {
            return null;
        }
        try {
            return Enum.valueOf(type, value.toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_'));
        } catch (IllegalArgumentException unknown) {
            throw new McpToolException("\"" + name + "\" must be one of " + names(type.getEnumConstants()) + ".");
        }
    }
}
