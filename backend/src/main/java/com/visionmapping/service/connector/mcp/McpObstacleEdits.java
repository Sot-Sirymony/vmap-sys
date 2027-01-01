package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;

import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V151 (FR-151-08 to FR-151-13): every detail of an obstacle on add and
 * update, its place included. The app's rules decide what is allowed
 * (BR-151-01).
 */
@Component
@RequiredArgsConstructor
public class McpObstacleEdits {

    private static final String TEXT = "string";
    private static final String STEP = "step";
    private static final String TASK = "task";
    private static final String DREAM = "dream";
    private static final String STATUS = "status";
    private static final String HELPERS = "helpers";
    private static final String STEP_ID = "relatedStepId";
    private static final String TASK_ID = "relatedTaskId";
    static final String ONE_PLACE = "Put the obstacle on one step or one task: give step or task, not both.";

    private final McpSupport support;
    private final McpObstacles view;
    private final ObstacleService obstacles;
    private final VisionStepService steps;
    private final TaskItemService tasks;

    // ------------------------------------------------------------------ schemas

    static Map<String, Object> addFields() {
        Map<String, Object> fields = new LinkedHashMap<>(sharedFields());
        fields.put(STEP, prop(TEXT, "Step code or id the obstacle is on."));
        fields.put(TASK, prop(TEXT, "Task code or id the obstacle is on."));
        fields.put(DREAM, prop(TEXT, "Only for a conflict with a person (type PARTNER, with one of the four answers) that is on no step: the dream it touches."));
        fields.put("title", prop(TEXT, "The obstacle in a few words."));
        fields.put("type", enumProp("What is missing. Left out, the app guesses it from the title.", names(ObstacleType.values())));
        fields.put("severity", enumProp("Default Medium.", names(Severity.values())));
        fields.put(STATUS, enumProp("Default OPEN.", names(ObstacleStatus.values())));
        fields.put(HELPERS, McpArgs.arrayProp("Optional: who or what can help.", McpRecordTools.MAX_HELPERS, Map.of(
                "type", "object",
                "properties", Map.of(
                        "helper", prop(TEXT, "Helper code (H-001) or id."),
                        "help_status", enumProp("Default TO_ASK.", names(HelpStatus.values())),
                        "note", prop(TEXT, "Optional note on the help.")),
                "required", List.of("helper"))));
        return fields;
    }

    static Map<String, Object> updateFields() {
        Map<String, Object> fields = new LinkedHashMap<>(sharedFields());
        fields.put("obstacle_id", prop(McpRecordTools.ID, "The obstacle's id."));
        fields.put(STEP, prop(TEXT, "Moves it to this step (code or id); its goal and dream follow."));
        fields.put(TASK, prop(TEXT, "Moves it to this task (code or id)."));
        fields.put(DREAM, prop(TEXT, "Only for a conflict with a person: takes it off its step and keeps this dream."));
        fields.put("title", prop(TEXT, "New title."));
        fields.put("type", enumProp("What is missing.", names(ObstacleType.values())));
        fields.put("severity", enumProp("How serious.", names(Severity.values())));
        fields.put(STATUS, enumProp("New status.", names(ObstacleStatus.values())));
        return fields;
    }

    private static Map<String, Object> sharedFields() {
        Map<String, Object> fields = new LinkedHashMap<>();
        fields.put("description", prop(TEXT, "Details; \"\" clears them."));
        fields.put("letter_rank", McpArgs.rankProp());
        fields.put("root_cause", prop(TEXT, "Why it happens; needed for RESOLVED. \"\" clears it."));
        fields.put("creative_alternatives", prop(TEXT, "Other ways around it, one per line; three are needed for ACCEPTED. \"\" clears them."));
        fields.put("solution", prop(TEXT, "How to remove it; \"\" clears it."));
        // FR-151-11: needed to resolve a PARTNER obstacle (BR-51); they name nobody (D-151-1).
        fields.put("no_character_attacks", prop("boolean", "PARTNER only: did I keep from attacking their character? The user's own answer."));
        fields.put("stayed_on_incident", prop("boolean", "PARTNER only: did I stay on what happened? The user's own answer."));
        fields.put("no_threats_or_sarcasm", prop("boolean", "PARTNER only: did I keep from threats and sarcasm? The user's own answer."));
        fields.put("defined_win_win", prop("boolean", "PARTNER only: did I say what would be good for both? The user's own answer."));
        return fields;
    }

    // ---------------------------------------------------------------------- add

    Object add(JsonNode args) {
        Map<String, Object> fields = words(args);
        fields.put("title", requiredText(args, "title"));
        Map<String, Object> place = place(args);
        if (place.isEmpty()) {
            throw new McpToolException(ONE_PLACE + " A conflict with a person may have a dream instead.");
        }
        fields.putAll(place);
        fields.put(HELPERS, helpers(args));
        ObstacleResponse added = obstacles.createObstacle(support.valid(
                support.merge().merge(Map.of(), ObstacleRequest.class, fields)));
        support.recordAdded("add_obstacle", McpKind.OBSTACLE, added);
        return Map.of("added", view.row(added));
    }

    private List<Map<String, Object>> helpers(JsonNode args) {
        List<Map<String, Object>> links = new ArrayList<>();
        args.path(HELPERS).forEach(each -> {
            Map<String, Object> link = new LinkedHashMap<>();
            link.put("helperId", support.records().id(support.records().find(McpKind.HELPER, requiredText(each, "helper"))));
            link.put("helpStatus", optionalEnum(each, "help_status", HelpStatus.class));
            link.put("note", optionalText(each, "note"));
            links.add(link);
        });
        return links;
    }

    // ------------------------------------------------------------------- update

    Object update(JsonNode args) {
        ObstacleResponse before = view.get(requiredLong(args, "obstacle_id"));
        Map<String, Object> changes = words(args);
        changes.putAll(place(args));
        Long taskId = changes.containsKey(TASK_ID) ? (Long) changes.get(TASK_ID) : before.relatedTaskId();
        TaskItemResponse blocked = taskId == null ? null : blocked(tasks.getTask(taskId));
        McpSupport.Edit edit = support.edit("update_obstacle", McpKind.OBSTACLE, before, changes, null, () -> released(blocked));
        ObstacleResponse after = (ObstacleResponse) edit.after();
        Map<String, Object> answer = support.editAnswer(McpKind.OBSTACLE, edit);
        answer.put("updated", view.row(after));
        String note = workNote(after, blocked);
        if (note != null && edit.diff().after().containsKey(STATUS)) {
            answer.put("note", note);
        }
        return answer;
    }

    @Nullable
    private static TaskItemResponse blocked(TaskItemResponse task) {
        return task.status() == WorkStatus.BLOCKED ? task : null;
    }

    /** FR-151-13: the task this change took out of Blocked, kept with the change so that undo can put it back. */
    private Map<String, Object> released(@Nullable TaskItemResponse blocked) {
        if (blocked == null) {
            return Map.of();
        }
        support.evictCaches();
        if (tasks.getTask(blocked.id()).status() == WorkStatus.BLOCKED) {
            return Map.of();
        }
        Map<String, Object> task = new LinkedHashMap<>();
        task.put("id", blocked.id());
        task.put("reason", blocked.blockerReason());
        return Map.of(McpPlanOps.RELEASED_TASK, task);
    }

    /** FR-151-12: what closing did to the work it held up. */
    @Nullable
    private String workNote(ObstacleResponse after, @Nullable TaskItemResponse blocked) {
        if (McpObstacles.open(after)) {
            return null;
        }
        if (blocked != null) {
            return tasks.getTask(blocked.id()).status() == WorkStatus.BLOCKED
                    ? "Task " + blocked.code() + " is still Blocked. Offer update_task when the work can go on."
                    : "Task " + blocked.code() + " is no longer Blocked: it is In Progress now.";
        }
        if (after.relatedTaskId() == null && after.relatedStepId() != null) {
            var step = steps.getStep(after.relatedStepId());
            if (step.status() == WorkStatus.BLOCKED) {
                return "Step " + step.code() + " is still Blocked. Offer update_step_status when the work can go on.";
            }
        }
        return null;
    }

    // ------------------------------------------------------------------- shared

    /** Every field but the title on add, the place and the helpers; only what Claude sent. */
    private static Map<String, Object> words(JsonNode args) {
        Map<String, Object> changes = new LinkedHashMap<>();
        for (String name : List.of("title", "description", "solution")) {
            McpSupport.put(changes, args, name, name, a -> optionalText(a, name));
        }
        McpSupport.put(changes, args, "type", "obstacleType", a -> optionalEnum(a, "type", ObstacleType.class));
        McpSupport.put(changes, args, "severity", "severity", a -> optionalEnum(a, "severity", Severity.class));
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> McpArgs.letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "root_cause", "rootCause", a -> optionalText(a, "root_cause"));
        McpSupport.put(changes, args, "creative_alternatives", "creativeAlternatives", a -> optionalText(a, "creative_alternatives"));
        McpSupport.put(changes, args, STATUS, STATUS, a -> optionalEnum(a, STATUS, ObstacleStatus.class));
        McpObstacles.ANSWERS.forEach((name, field) -> McpSupport.put(changes, args, name, field, a -> optionalBoolean(a, name)));
        return changes;
    }

    /** FR-151-09, FR-151-10: the whole place, so the old one never stays beside the new one; empty when none was given. */
    private Map<String, Object> place(JsonNode args) {
        String step = optionalText(args, STEP);
        String task = optionalText(args, TASK);
        String dream = optionalText(args, DREAM);
        Map<String, Object> place = new LinkedHashMap<>();
        long given = Stream.of(step != null, task != null, dream != null).filter(Boolean::booleanValue).count();
        if (given > 1) {
            throw new McpToolException(dream == null ? ONE_PLACE : "Give one place: step, task or dream.");
        }
        if (given == 0) {
            return place;
        }
        place.put(STEP_ID, step == null ? null : support.resolveStep(step).id());
        place.put(TASK_ID, task == null ? null : support.resolveTask(task).id());
        place.put("relatedGoalId", null);
        place.put("relatedDreamId", dream == null ? null : support.resolveDream(dream).id());
        return place;
    }
}
