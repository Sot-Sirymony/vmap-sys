package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.arrayProp;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;

import com.visionmapping.dto.request.GapStepRequest;
import com.visionmapping.dto.request.TaskSplitRequest;
import com.visionmapping.dto.response.GapStepResponse;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.TaskSplitOutcome;
import com.visionmapping.service.GapStepService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.MessageSendService;
import com.visionmapping.service.TaskItemService;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V149 phase 3 (FR-149-15 to 18): the app's one-press actions on a task, step,
 * obstacle, helper and message. Each answers short summaries, never the whole
 * response, so private fields stay in (BR-147-02).
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpPlanShapeActions {

    private static final String ROWS = "rows";
    private static final String ORIGINAL = "original";

    private final TaskItemService tasks;
    private final GapStepService gapSteps;
    private final HelperService helpers;
    private final MessageSendService messageSend;
    private final McpSupport support;

    List<McpCatalogKind.Action> task() {
        return List.of(onRecord("split", "Breaks the task into 2 to 5 smaller tasks under the same step.", Map.of(
                        ROWS, arrayProp("The new tasks.", 5, Map.of("type", "object", "properties", Map.of(
                                "title", prop("string", "The task."), "due_date", prop("string", "YYYY-MM-DD."),
                                "owner", prop("string", "Optional."), "priority", enumProp("Optional.", names(Priority.values()))))),
                        ORIGINAL, enumProp("KEEP keeps the task as a checklist parent; REPLACE archives it.",
                                names(TaskSplitOutcome.values()))),
                List.of(ROWS, ORIGINAL), NOT_UNDONE, this::split));
    }

    List<McpCatalogKind.Action> step() {
        return List.of(onRecord("find_help_step", "Makes a \"find help\" step in the same goal for what this step is missing.",
                gapStepInputs(), List.of("title", "target_date"), "Archive the new step to take it back.",
                (id, in) -> gapStep(gapSteps.createFromStep(id, gapStepRequest(in)))));
    }

    List<McpCatalogKind.Action> helper() {
        return List.of(onRecord("link_partner", "Links the helper to a partner, or makes a partner from the helper.",
                Map.of("partner", prop("string", "Optional partner code; left out makes one.")), List.of(),
                "Change the helper in the app.", (id, in) -> {
                    String ref = optionalText(in, "partner");
                    Long partnerId = ref == null ? null : support.records().id(support.records().find(McpKind.PARTNER, ref));
                    helpers.linkPartner(id, partnerId);
                    return support.summary(McpKind.HELPER, support.records().get(McpKind.HELPER, id));
                }));
    }

    McpCatalogKind.Action unsend() {
        return onRecord("undo_sent", "Takes back that a message was marked sent.", Map.of(), List.of(),
                "Mark it sent again with mark_message_sent.",
                (id, in) -> support.summary(McpKind.MESSAGE, messageSend.undoSent(id, null)));
    }

    private Object split(Long id, JsonNode inputs) {
        List<TaskSplitRequest.Row> rows = new ArrayList<>();
        inputs.path(ROWS).forEach(row -> {
            McpInputCheck.checkFields(List.of("title", "due_date", "owner", "priority"), row, ROWS);
            rows.add(new TaskSplitRequest.Row(optionalText(row, "title"), optionalDate(row, "due_date"),
                    optionalText(row, "owner"), optionalEnum(row, "priority", Priority.class)));
        });
        var result = tasks.splitTask(id, support.valid(new TaskSplitRequest(rows,
                optionalEnum(inputs, ORIGINAL, TaskSplitOutcome.class))));
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("created", result.created().stream().map(task -> support.summary(McpKind.TASK, task)).toList());
        answer.put(ORIGINAL, support.summary(McpKind.TASK, result.original()));
        return answer;
    }

    private static Map<String, Object> gapStepInputs() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put("title", prop("string", "The new step."));
        inputs.put("target_date", prop("string", "YYYY-MM-DD."));
        inputs.put("description", prop("string", "Optional."));
        inputs.put("owner", prop("string", "Optional; the user when left out."));
        inputs.put("priority", enumProp("Default MEDIUM.", names(Priority.values())));
        inputs.put("gap_kind", prop("string", "Optional: what is missing."));
        inputs.put("create_partner", prop("boolean", "Also add a To Contact partner."));
        inputs.put("partner_name", prop("string", "That partner's name."));
        inputs.put("partner_support_type", enumProp("Their support type.", names(PartnerSupportType.values())));
        return inputs;
    }

    private GapStepRequest gapStepRequest(JsonNode in) {
        String goal = optionalText(in, "goal");
        return support.valid(new GapStepRequest(goal == null ? null : support.resolveGoal(goal).id(), optionalText(in, "title"),
                optionalText(in, "description"), Objects.requireNonNullElseGet(optionalText(in, "owner"), support::defaultOwner),
                Objects.requireNonNullElse(optionalEnum(in, "priority", Priority.class), Priority.MEDIUM),
                optionalDate(in, "target_date"), optionalText(in, "gap_kind"),
                Boolean.TRUE.equals(optionalBoolean(in, "create_partner")), optionalText(in, "partner_name"),
                optionalEnum(in, "partner_support_type", PartnerSupportType.class)));
    }

    private Map<String, Object> gapStep(GapStepResponse made) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("step", support.summary(McpKind.STEP, made.step()));
        if (made.partner() != null) {
            answer.put("partner", support.summary(McpKind.PARTNER, made.partner()));
        }
        if (made.obstacle() != null) {
            answer.put("obstacle", support.summary(McpKind.OBSTACLE, made.obstacle()));
        }
        return answer;
    }
}
