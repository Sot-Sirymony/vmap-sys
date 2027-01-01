package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.arrayProp;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.letterRank;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalInt;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalNumber;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import org.jspecify.annotations.Nullable;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.dto.request.DreamRequest;
import com.visionmapping.dto.request.GrowthRequests;
import com.visionmapping.dto.request.VisionAreaRequest;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.LifecycleStatus;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.DreamClarity;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.ProgressOverride;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V72.1 phase 1 (FR-72.1-01 to 12, FR-72.1-34 to 36): edit the plan tree.
 * Every edit changes only the fields Claude sends; dreams, goals and steps
 * take a start date and a target date.
 */
@Component
@RequiredArgsConstructor
public class McpPlanEditTools implements McpToolProvider {

    static final String DATE = "YYYY-MM-DD; \"\" clears it.";
    static final String USE_ARCHIVE = "To archive, use archive_item.";
    static final Map<DreamClarity.Part, String> CLARITY_QUESTIONS = Map.of(
            DreamClarity.Part.TITLE, "What exactly do you want to achieve?",
            DreamClarity.Part.WHY_IMPORTANT, "Why does this matter to you?",
            DreamClarity.Part.SUCCESS_DEFINITION, "What will success look like?",
            DreamClarity.Part.TARGET_DATE, "When do you want to achieve it?",
            DreamClarity.Part.PRIORITY, "How important is it next to your other dreams?");

    private final McpSupport support;
    private final McpPlanOps ops;
    private final VisionAreaService areas;
    private final DreamService dreams;
    private final GoalService goals;
    private final TaskItemService tasks;

    @Override
    public int order() {
        return 10;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(
                write("add_vision_area", "Add a vision area",
                        "Adds a vision area: a major life or work area such as Career or Health. Ask the user before calling.",
                        schema(Map.of("name", prop("string", "The area's name."),
                                "description", prop("string", "Optional details."),
                                "vision_statement", prop("string", "Optional: this part of life at its best."),
                                "letter_rank", McpArgs.rankProp(),
                                "priority", enumProp("Default Medium.", names(Priority.values()))), List.of("name")),
                        this::addVisionArea),
                write("update_vision_area", "Update a vision area",
                        "Changes a vision area's name, description, vision statement, priority, letter rank or status. "
                                + "Only the fields sent change. Ask the user before calling.",
                        schema(Map.of("area", prop("string", "Area code such as VA-001, or its id."),
                                "name", prop("string", "New name."),
                                "description", prop("string", "New details; \"\" clears them."),
                                "vision_statement", prop("string", "New vision statement; \"\" clears it."),
                                "priority", enumProp("New priority.", names(Priority.values())),
                                "letter_rank", prop("string", "One letter A to Z; \"\" clears it."),
                                "status", enumProp("New status. " + USE_ARCHIVE, List.of("ACTIVE", "PAUSED", "COMPLETED"))),
                                List.of("area")),
                        this::updateVisionArea),
                write("add_dream", "Add a dream",
                        "Adds a dream under a vision area. It needs the area, a title, why it matters, what success looks like, "
                                + "a priority and a target date, as the app does. If parts are vague the answer lists questions to ask "
                                + "the user. Ask the user before calling.",
                        schema(Map.ofEntries(
                                Map.entry("vision_area", prop("string", "Area code such as VA-001, or its id.")),
                                Map.entry("title", prop("string", "The dream.")),
                                Map.entry("why_important", prop("string", "Why it matters to the user.")),
                                Map.entry("success_definition", prop("string", "What success will look like.")),
                                Map.entry("priority", enumProp("How important.", names(Priority.values()))),
                                Map.entry("target_date", prop("string", "YYYY-MM-DD.")),
                                Map.entry("start_date", prop("string", "Optional YYYY-MM-DD.")),
                                Map.entry("dream_type", enumProp("Default LONG_TERM.", names(DreamType.values()))),
                                Map.entry("description", prop("string", "Optional details.")),
                                Map.entry("letter_rank", McpArgs.rankProp()),
                                Map.entry("moonshot", prop("boolean", "A bold dream beyond the user's current reach.")),
                                Map.entry("moonshot_vision", prop("string", "Optional: the moonshot picture.")),
                                Map.entry("schedule_mode", enumProp("How dates are planned. Default BOTTOM_UP.", names(ScheduleMode.values()))),
                                Map.entry("image_url", prop("string", "Optional link to a picture of it, http:// or https://.")),
                                Map.entry("status", enumProp("Default ACTIVE.", List.of("IDEA", "ACTIVE", "PAUSED")))),
                                List.of("vision_area", "title", "why_important", "success_definition", "priority", "target_date")),
                        this::addDream),
                write("update_dream", "Update a dream",
                        "Changes any of a dream's fields: title, description, why important, success definition, dream type, priority, "
                                + "letter rank, start date, target date, status, moonshot, schedule mode, image link, or makes it the current dream. "
                                + "Only the fields sent change. Ask the user before calling. For more than 3 items, use preview_plan_changes.",
                        schema(Map.ofEntries(
                                Map.entry("dream", prop("string", "Dream code such as D-001, or its id.")),
                                Map.entry("title", prop("string", "New title.")),
                                Map.entry("description", prop("string", "New details; \"\" clears them.")),
                                Map.entry("why_important", prop("string", "Why it matters.")),
                                Map.entry("success_definition", prop("string", "What success looks like.")),
                                Map.entry("dream_type", enumProp("New type.", names(DreamType.values()))),
                                Map.entry("priority", enumProp("New priority.", names(Priority.values()))),
                                Map.entry("letter_rank", prop("string", "One letter A to Z; \"\" clears it.")),
                                Map.entry("start_date", prop("string", "Start date, " + DATE)),
                                Map.entry("target_date", prop("string", "Target date, " + DATE)),
                                Map.entry("status", enumProp("New status. " + USE_ARCHIVE, List.of("IDEA", "ACTIVE", "PAUSED", "COMPLETED"))),
                                Map.entry("moonshot", prop("boolean", "A bold dream beyond the user's current reach.")),
                                Map.entry("moonshot_vision", prop("string", "The moonshot picture; \"\" clears it.")),
                                Map.entry("image_url", prop("string", "Link to a picture of it, http:// or https://; \"\" clears it.")),
                                Map.entry("schedule_mode", enumProp("How dates are planned.", names(ScheduleMode.values()))),
                                Map.entry("current", prop("boolean", "true makes it the dream the user works on now."))),
                                List.of("dream")),
                        this::updateDream),
                write("update_goal", "Update a goal",
                        "Changes any of a goal's fields: title, description, success criteria, priority, letter rank, start date, "
                                + "target date, status, schedule mode, moonshot and life area. Only the fields sent change. COMPLETED is refused while steps or "
                                + "tasks are open, unless the user agreed in the chat and confirm_override is true. Ask the user before calling.",
                        schema(Map.ofEntries(
                                Map.entry("goal", prop("string", "Goal code such as G-003, or its id.")),
                                Map.entry("title", prop("string", "New title.")),
                                Map.entry("description", prop("string", "New details; \"\" clears them.")),
                                Map.entry("success_criteria", prop("string", "How the user will know it is reached.")),
                                Map.entry("priority", enumProp("New priority.", names(Priority.values()))),
                                Map.entry("letter_rank", prop("string", "One letter A to Z; \"\" clears it.")),
                                Map.entry("start_date", prop("string", "Start date, " + DATE)),
                                Map.entry("target_date", prop("string", "Target date, " + DATE)),
                                Map.entry("status", enumProp("New status.", names(WorkStatus.values()))),
                                Map.entry("schedule_mode", enumProp("How dates are planned.", names(ScheduleMode.values()))),
                                Map.entry("moonshot", prop("boolean", "A bold goal beyond the user's current reach.")),
                                Map.entry("moonshot_vision", prop("string", "The moonshot picture; \"\" clears it.")),
                                Map.entry("vision_area", prop("string", "Life area code (VA-); \"\" clears it.")),
                                Map.entry("confirm_override", prop("boolean",
                                        "Only with COMPLETED, after the user agreed to complete it with open work."))),
                                List.of("goal")),
                        this::updateGoal),
                write("update_step", "Update a step",
                        "Changes any of a step's fields: title, description, owner, order number, complex flag, priority, start date, "
                                + "target date, status, estimated hours, resources, the step it starts after, kind of gap and planned week, and its "
                                + "backup path (V74: backup_path, switch_trigger, active_path MAIN or BACKUP to switch). Only the fields sent change. Ask the user before calling.",
                        schema(Map.ofEntries(
                                Map.entry("step", prop("string", "Step code such as S-007, or its id.")),
                                Map.entry("title", prop("string", "New title.")),
                                Map.entry("description", prop("string", "New details; \"\" clears them.")),
                                Map.entry("owner", prop("string", "Who does it.")),
                                Map.entry("sequence_number", prop("integer", "Its number in the goal's order.")),
                                Map.entry("complex", prop("boolean", "true when it needs several tasks.")),
                                Map.entry("priority", enumProp("New priority.", names(Priority.values()))),
                                Map.entry("start_date", prop("string", "Start date, " + DATE)),
                                Map.entry("target_date", prop("string", "Target date, " + DATE)),
                                Map.entry("status", enumProp("New status.", names(WorkStatus.values()))),
                                Map.entry("estimated_hours", prop("number", "Hours planned; null clears them.")),
                                Map.entry("resources", prop("string", "People, tools and money it needs; \"\" clears them.")),
                                Map.entry("starts_after", prop("string", "The step of the same goal it starts after; \"\" clears it.")),
                                Map.entry("gap_kind", McpArgs.clearableEnum("What the user does not have yet; \"\" clears it.", names(ObstacleType.values()))),
                                Map.entry("planned_week", prop("string", "Any day of the week to do it in, " + DATE)),
                                Map.entry("backup_path", prop("string", "Another way to finish the step if the main way fails; \"\" clears it.")),
                                Map.entry("switch_trigger", prop("string", "The sign that it is time to switch to the backup path.")),
                                Map.entry("active_path", enumProp("The path in use: MAIN or BACKUP.", List.of("MAIN", "BACKUP")))),
                                List.of("step")),
                        this::updateStep),
                write("set_progress", "Set custom progress",
                        "Sets a custom progress percentage on a dream, goal or step, or clears it so it follows its children again. "
                                + "Custom values stay marked as custom in the app. For a task, use update_task. Ask the user before calling.",
                        schema(Map.of("item", prop("string", "Dream, goal or step code, such as G-003."),
                                "percent", prop("number", "0 to 100."),
                                "clear", prop("boolean", "true removes the custom value.")), List.of("item")),
                        this::setProgress),
                write("reorder", "Reorder children",
                        "Sets the order of the dreams in a vision area, the goals in a dream, the steps in a goal or the tasks in a step. "
                                + "Give the parent and every child code in the new order. Ask the user before calling.",
                        schema(Map.of("parent", prop("string", "Parent code, such as D-001, or vision_areas."),
                                "items", arrayProp("Every child code, in the new order.", McpRecords.MAX_LOOKUP,
                                        Map.of("type", "string"))), List.of("parent", "items")),
                        this::reorder),
                write("move_item", "Move to another parent",
                        "Moves a task to another step, a step to another goal, a goal to another dream, or a dream to another "
                                + "vision area. Progress is worked out again on both sides. Ask the user before calling.",
                        schema(Map.of("item", prop("string", "Code of the item to move, such as S-012."),
                                "to", prop("string", "Code of the new parent, such as G-020.")), List.of("item", "to")),
                        this::moveItem));
    }

    // -------------------------------------------------------------------- areas

    private Object addVisionArea(JsonNode args) {
        VisionAreaRequest request = new VisionAreaRequest(requiredText(args, "name"), optionalText(args, "description"),
                optionalText(args, "vision_statement"), McpSupport.priority(args), letterRank(args, "letter_rank"), LifecycleStatus.ACTIVE);
        VisionAreaResponse area = areas.createVisionArea(support.valid(request));
        support.recordAdded("add_vision_area", McpKind.AREA, area);
        return Map.of("added", support.summary(McpKind.AREA, area));
    }

    private Object updateVisionArea(JsonNode args) {
        Object area = support.records().find(McpKind.AREA, requiredText(args, "area"));
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "name", "name", a -> optionalText(a, "name"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "vision_statement", "visionStatement", a -> optionalText(a, "vision_statement"));
        McpSupport.put(changes, args, "priority", "priority", a -> optionalEnum(a, "priority", Priority.class));
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "status", "status", a -> notArchived(optionalEnum(a, "status", LifecycleStatus.class)));
        return support.editAnswer(McpKind.AREA, support.edit("update_vision_area", McpKind.AREA, area, changes, null));
    }

    // ------------------------------------------------------------------- dreams

    private Object addDream(JsonNode args) {
        Object area = support.records().find(McpKind.AREA, requiredText(args, "vision_area"));
        LocalDate target = optionalDate(args, "target_date");
        Priority priority = optionalEnum(args, "priority", Priority.class);
        String title = requiredText(args, "title");
        String why = optionalText(args, "why_important");
        String success = optionalText(args, "success_definition");
        if (why == null || success == null || target == null || priority == null) {
            Map<String, Object> answer = new LinkedHashMap<>();
            answer.put("saved", false);
            answer.put("ask_the_user", clarityQuestions(title, why, success, target, priority));
            return answer;
        }
        DreamStatus status = Objects.requireNonNullElse(optionalEnum(args, "status", DreamStatus.class), DreamStatus.ACTIVE);
        DreamRequest request = new DreamRequest(support.records().id(area), title, optionalText(args, "description"), why, success,
                Objects.requireNonNullElse(optionalEnum(args, "dream_type", DreamType.class), DreamType.LONG_TERM), priority,
                letterRank(args, "letter_rank"), target, notArchived(status), Boolean.TRUE.equals(optionalBoolean(args, "moonshot")),
                optionalText(args, "moonshot_vision"), optionalText(args, "image_url"),
                Objects.requireNonNullElse(optionalEnum(args, "schedule_mode", ScheduleMode.class), ScheduleMode.BOTTOM_UP),
                null, null, null, null, null, null, null, null, optionalDate(args, "start_date"));
        DreamResponse dream = dreams.createDream(support.valid(request));
        support.recordAdded("add_dream", McpKind.DREAM, dream);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("added", support.dreamSummary(dream));
        List<String> questions = clarityQuestions(title, why, success, target, priority);
        if (!questions.isEmpty()) {
            answer.put("could_be_clearer", questions);
        }
        return answer;
    }

    private List<String> clarityQuestions(String title, String why, String success, LocalDate target, Priority priority) {
        return DreamClarity.check(title, why, success, target, priority, support.today()).stream()
                .filter(part -> part.state() != DreamClarity.State.CLEAR)
                .map(part -> CLARITY_QUESTIONS.get(part.part()))
                .toList();
    }

    private Object updateDream(JsonNode args) {
        DreamResponse dream = (DreamResponse) support.records().find(McpKind.DREAM, requiredText(args, "dream"));
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "title", "title", a -> optionalText(a, "title"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "why_important", "whyImportant", a -> optionalText(a, "why_important"));
        McpSupport.put(changes, args, "success_definition", "successDefinition", a -> optionalText(a, "success_definition"));
        McpSupport.put(changes, args, "dream_type", "dreamType", a -> optionalEnum(a, "dream_type", DreamType.class));
        McpSupport.put(changes, args, "priority", "priority", a -> optionalEnum(a, "priority", Priority.class));
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "start_date", "startDate", a -> optionalDate(a, "start_date"));
        McpSupport.put(changes, args, "target_date", "targetDate", a -> optionalDate(a, "target_date"));
        McpSupport.put(changes, args, "status", "status", a -> notArchived(optionalEnum(a, "status", DreamStatus.class)));
        McpSupport.put(changes, args, "moonshot", "moonshot", a -> Boolean.TRUE.equals(optionalBoolean(a, "moonshot")));
        McpSupport.put(changes, args, "moonshot_vision", "moonshotVision", a -> optionalText(a, "moonshot_vision"));
        McpSupport.put(changes, args, "schedule_mode", "scheduleMode", a -> optionalEnum(a, "schedule_mode", ScheduleMode.class));
        McpSupport.put(changes, args, "image_url", "imageUrl", a -> optionalText(a, "image_url"));
        McpSupport.Edit edit = support.edit("update_dream", McpKind.DREAM, dream, changes, null);
        if (Boolean.TRUE.equals(optionalBoolean(args, "current")) && !dream.current()) {
            DreamResponse current = dreams.markCurrent(dream.id());
            McpRecordMerge.Diff diff = support.merge().diff(dream, current, List.of("current"));
            support.recordChange("update_dream", McpKind.DREAM.name(), dream.id(), dream.code(), "current", diff, null);
            edit = new McpSupport.Edit(current, merged(edit.diff(), diff));
        }
        return support.editAnswer(McpKind.DREAM, edit);
    }

    // -------------------------------------------------------------------- goals

    private Object updateGoal(JsonNode args) {
        GoalResponse goal = (GoalResponse) support.records().find(McpKind.GOAL, requiredText(args, "goal"));
        WorkStatus status = optionalEnum(args, "status", WorkStatus.class);
        boolean override = Boolean.TRUE.equals(optionalBoolean(args, "confirm_override")) && status == WorkStatus.COMPLETED;
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "title", "title", a -> optionalText(a, "title"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "success_criteria", "successCriteria", a -> optionalText(a, "success_criteria"));
        McpSupport.put(changes, args, "priority", "priority", a -> optionalEnum(a, "priority", Priority.class));
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "start_date", "startDate", a -> optionalDate(a, "start_date"));
        McpSupport.put(changes, args, "target_date", "targetDate", a -> optionalDate(a, "target_date"));
        McpSupport.put(changes, args, "schedule_mode", "scheduleMode", a -> optionalEnum(a, "schedule_mode", ScheduleMode.class));
        McpSupport.put(changes, args, "moonshot", "moonshot", a -> Boolean.TRUE.equals(optionalBoolean(a, "moonshot")));
        McpSupport.put(changes, args, "moonshot_vision", "moonshotVision", a -> optionalText(a, "moonshot_vision"));
        McpSupport.put(changes, args, "vision_area", "visionAreaId", support::areaId);
        if (status != null && !override) {
            changes.put("status", status);
        }
        McpSupport.Edit edit = support.edit("update_goal", McpKind.GOAL, goal, changes, null);
        if (override) {
            // CLAUDE.md rule 8: completed with open work only after the user agreed; marked as a manual override.
            GoalResponse before = (GoalResponse) edit.after();
            GoalResponse completed = goals.updateGoalStatus(goal.id(), WorkStatus.COMPLETED, ProgressOverride.MANUAL);
            McpRecordMerge.Diff diff = support.merge().diff(before, completed, List.of("status"));
            support.recordChange("update_goal", McpKind.GOAL.name(), goal.id(), goal.code(), "updated", diff, null);
            edit = new McpSupport.Edit(completed, merged(edit.diff(), diff));
        }
        Map<String, Object> answer = support.editAnswer(McpKind.GOAL, edit);
        if (override) {
            answer.put("note", "Completed as a manual override: the app marks it so.");
        }
        return answer;
    }

    // -------------------------------------------------------------------- steps

    private Object updateStep(JsonNode args) {
        VisionStepResponse step = (VisionStepResponse) support.records().find(McpKind.STEP, requiredText(args, "step"));
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "title", "title", a -> optionalText(a, "title"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "owner", "owner", a -> optionalText(a, "owner"));
        McpSupport.put(changes, args, "sequence_number", "sequenceNumber", a -> optionalInt(a, "sequence_number"));
        McpSupport.put(changes, args, "complex", "complex", a -> Boolean.TRUE.equals(optionalBoolean(a, "complex")));
        McpSupport.put(changes, args, "priority", "priority", a -> optionalEnum(a, "priority", Priority.class));
        McpSupport.put(changes, args, "start_date", "startDate", a -> optionalDate(a, "start_date"));
        McpSupport.put(changes, args, "target_date", "targetDate", a -> optionalDate(a, "target_date"));
        McpSupport.put(changes, args, "status", "status", a -> optionalEnum(a, "status", WorkStatus.class));
        McpSupport.put(changes, args, "estimated_hours", "estimatedHours", a -> optionalNumber(a, "estimated_hours"));
        McpSupport.put(changes, args, "resources", "resources", a -> optionalText(a, "resources"));
        McpSupport.put(changes, args, "gap_kind", "gapKind", a -> optionalEnum(a, "gap_kind", ObstacleType.class));
        McpSupport.put(changes, args, "starts_after", "startsAfterStepId", a -> {
            String after = optionalText(a, "starts_after");
            return after == null ? null : support.resolveStep(after).id();
        });
        boolean pathSent = args.has("backup_path") || args.has("switch_trigger") || args.has("active_path") || args.has("planned_week");
        if (changes.isEmpty() && !pathSent) {
            throw new McpToolException("Give at least one field to change.");
        }
        McpSupport.Edit edit = changes.isEmpty() ? new McpSupport.Edit(step, new McpRecordMerge.Diff(Map.of(), Map.of()))
                : support.edit("update_step", McpKind.STEP, step, changes, null);
        if (pathSent) {
            // V74 (FR-74-47): the backup path, through the app's own path save. V147 (FR-147-15): with its old values, for undo.
            String active = optionalText(args, "active_path");
            VisionStepResponse withPath = support.records().updatePath(step.id(), support.valid(new GrowthRequests.StepPathRequest(
                    pathText(args, "backup_path"), pathText(args, "switch_trigger"),
                    active == null ? null : active.toUpperCase(java.util.Locale.ROOT),
                    args.has("planned_week") ? Objects.toString(optionalDate(args, "planned_week"), "") : null)));
            McpRecordMerge.Diff diff = support.merge().diff(edit.after(), withPath, McpPlanOps.PATH_FIELDS);
            if (!diff.isEmpty()) {
                support.recordChange("update_step", McpKind.STEP.name(), step.id(), withPath.code(), McpPlanOps.PATH, diff, null);
            }
            edit = new McpSupport.Edit(withPath, merged(edit.diff(), diff));
        }
        Map<String, Object> answer = support.editAnswer(McpKind.STEP, edit);
        VisionStepResponse after = (VisionStepResponse) edit.after();
        if (pathSent) {
            answer.put("backup_path", after.backupPath());
            answer.put("switch_trigger", after.switchTrigger());
            answer.put("active_path", after.activePath());
            answer.put("planned_week", after.plannedWeek());
        }
        boolean hasTasks = tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream().anyMatch(task -> after.id().equals(task.stepId()));
        if (after.complex() && !hasTasks) {
            // CLAUDE.md rule 7: a complex step should be broken into tasks.
            answer.put("next", "This step is complex and has no tasks yet. Ask the user which tasks it needs, then add them with add_task.");
        }
        return answer;
    }

    /** Null keeps what is saved; "" clears it. */
    @Nullable
    private static String pathText(JsonNode args, String name) {
        return args.has(name) ? Objects.requireNonNullElse(optionalText(args, name), "") : null;
    }

    // ----------------------------------------------------------- progress, order

    private Object setProgress(JsonNode args) {
        McpRecords.Found found = support.records().findByCode(requiredText(args, "item"));
        BigDecimal percent = optionalNumber(args, "percent");
        boolean clear = Boolean.TRUE.equals(optionalBoolean(args, "clear"));
        if (!clear && percent == null) {
            throw new McpToolException("Give percent (0 to 100), or clear: true.");
        }
        if (percent != null && (percent.signum() < 0 || percent.compareTo(BigDecimal.valueOf(100)) > 0)) {
            throw new McpToolException("percent must be from 0 to 100.");
        }
        Long id = support.records().id(found.record());
        Object after = ops.setProgress(found.kind(), id, clear ? null : percent);
        McpRecordMerge.Diff diff = support.merge().diff(found.record(), after, List.of("progressPercent", "progressCustom"));
        if (!diff.isEmpty()) {
            support.recordChange("set_progress", found.kind().name(), id, support.records().code(after), "progress", diff, null);
        }
        return support.editAnswer(found.kind(), new McpSupport.Edit(after, diff));
    }

    private Object reorder(JsonNode args) {
        String parentRef = requiredText(args, "parent");
        if ("vision_areas".equalsIgnoreCase(parentRef)) {
            return reorderAreas(args);
        }
        McpRecords.Found parent = support.records().findByCode(parentRef);
        McpKind childKind = McpPlanOps.childKind(parent.kind());
        if (childKind == null) {
            throw new McpToolException("Give a vision area, dream, goal or step as the parent.");
        }
        Long parentId = support.records().id(parent.record());
        List<Object> children = ops.children(parent.kind(), parentId);
        Map<String, Long> byCode = new LinkedHashMap<>();
        children.forEach(child -> byCode.put(support.records().code(child), support.records().id(child)));
        List<Long> ordered = new ArrayList<>();
        for (JsonNode item : args.path("items")) {
            String code = item.asString("").strip().toUpperCase(java.util.Locale.ROOT);
            Long id = byCode.get(code);
            if (id == null) {
                throw new McpToolException(code + " is not one of the active " + childKind.label() + "s of "
                        + support.records().code(parent.record()) + ".");
            }
            if (!ordered.contains(id)) {
                ordered.add(id);
            }
        }
        if (ordered.size() != children.size()) {
            throw new McpToolException("List every " + childKind.label() + " of " + support.records().code(parent.record())
                    + ": " + String.join(", ", byCode.keySet()) + ".");
        }
        ops.reorder("reorder", parent.kind(), parent.record(), ordered, null);
        Function<Object, Map<String, Object>> summary = child -> support.summary(childKind, child);
        return Map.of("parent", support.records().code(parent.record()),
                "order", ops.children(parent.kind(), parentId).stream().map(summary).toList());
    }

    /** V149 (FR-149-19): vision areas have no parent, so they are named as a whole. */
    private Object reorderAreas(JsonNode args) {
        List<VisionAreaResponse> current = activeAreas();
        Map<String, Long> byCode = new LinkedHashMap<>();
        current.forEach(area -> byCode.put(support.records().code(area), support.records().id(area)));
        List<Long> ordered = new ArrayList<>();
        for (JsonNode item : args.path("items")) {
            String code = item.asString("").strip().toUpperCase(java.util.Locale.ROOT);
            Long id = byCode.get(code);
            if (id == null) {
                throw new McpToolException(code + " is not one of the active vision areas.");
            }
            if (!ordered.contains(id)) {
                ordered.add(id);
            }
        }
        if (ordered.size() != current.size()) {
            throw new McpToolException("List every vision area: " + String.join(", ", byCode.keySet()) + ".");
        }
        areas.reorderVisionAreas(ordered);
        support.recordChange("reorder", McpKind.AREA.name(), 0L, null, "reordered", null, null);
        support.evictCaches();
        return Map.of("parent", "vision_areas", "order", activeAreas().stream()
                .map(area -> support.summary(McpKind.AREA, area)).toList());
    }

    /** The vision areas in use, in the order the user dragged them into. */
    private List<VisionAreaResponse> activeAreas() {
        return areas.listVisionAreas(ArchiveFilter.ACTIVE_ONLY).stream()
                .sorted(java.util.Comparator.comparing(VisionAreaResponse::sortOrder,
                        java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder())))
                .toList();
    }

    private Object moveItem(JsonNode args) {
        McpRecords.Found item = support.records().findByCode(requiredText(args, "item"));
        McpRecords.Found to = support.records().findByCode(requiredText(args, "to"));
        McpKind wanted = McpPlanOps.parentKind(item.kind());
        if (wanted == null) {
            throw new McpToolException("A " + item.kind().label() + " cannot be moved.");
        }
        if (to.kind() != wanted) {
            throw new McpToolException("A " + item.kind().label() + " moves under a " + wanted.label() + ".");
        }
        Long toId = support.records().id(to.record());
        Map<String, Object> changes = new LinkedHashMap<>();
        changes.put(McpPlanOps.parentField(item.kind()), toId);
        if (item.kind() == McpKind.STEP) {
            changes.put("sequenceNumber", ops.lastSequence(toId) + 1);
            changes.put("startsAfterStepId", 0L);
        }
        McpSupport.Edit edit = support.edit("move_item", item.kind(), item.record(), changes, null);
        Map<String, Object> answer = support.editAnswer(item.kind(), edit);
        answer.put("moved_to", support.summary(to.kind(), support.records().get(to.kind(), toId)));
        return answer;
    }

    // ------------------------------------------------------------------ support

    private static <E extends Enum<E>> E notArchived(E status) {
        if (status != null && "ARCHIVED".equals(status.name())) {
            throw new McpToolException(USE_ARCHIVE);
        }
        return status;
    }

    private static McpRecordMerge.Diff merged(McpRecordMerge.Diff first, McpRecordMerge.Diff second) {
        Map<String, JsonNode> before = new LinkedHashMap<>(first.before());
        Map<String, JsonNode> after = new LinkedHashMap<>(first.after());
        second.before().forEach(before::putIfAbsent);
        after.putAll(second.after());
        return new McpRecordMerge.Diff(before, after);
    }
}
