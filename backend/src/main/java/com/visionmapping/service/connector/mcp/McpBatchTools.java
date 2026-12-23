package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.read;
import static com.visionmapping.service.connector.mcp.McpTool.writeOrReflections;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** V90 (FR-90-29): many changes saved in the background, each on its own, followed by a batch id. */
@Component
@RequiredArgsConstructor
public class McpBatchTools implements McpToolProvider {

    /** What a row of a batch may be, for Claude's connector and for the assistant. */
    public static final String ROWS = "Each row is one change. A row is either a row of preview_plan_changes (item, or add_dream_to, "
            + "add_goal_to, add_step_to, add_task_to or add_record), or {tool, input} with any tool that adds, changes, moves, archives "
            + "or restores, such as add_vision_area, add_obstacle, add_helper, add_partner, draft_message or add_review. Give a new item "
            + "a ref; later rows name it with new:<ref> wherever a code or id goes, such as add_goal_to new:d1 or obstacle_id new:o1.";

    private final ObjectProvider<McpBatches> batches;
    private final ObjectProvider<McpBatchOps> ops;

    @Override
    public int order() {
        return 45;
    }

    /** The input of a batch: the rows of a preview, and any other change with its tool. */
    public static Map<String, Object> changes() {
        return schema(Map.of("changes", McpArgs.arrayProp(ROWS, McpTimelineTools.MAX_CHANGES, schema(rowKeys(), List.of()))), List.of("changes"));
    }

    @Override
    public List<McpTool> tools() {
        Map<String, Object> id = schema(Map.of("batch_id", prop("string", "The batch_id from start_plan_batch.")), List.of("batch_id"));
        Map<String, Object> start = schema(Map.of(
                "changes", McpArgs.arrayProp(ROWS, McpTimelineTools.MAX_CHANGES, schema(rowKeys(), List.of())),
                "request_id", prop("string", "Optional: your own id for this request. Sending it again starts nothing twice.")),
                List.of("changes"));
        return List.of(
                writeOrReflections(McpBatchOps.START, "Start a batch of changes",
                        "Saves up to 200 changes in the background, each on its own: use it for more than 3 changes. First show the user "
                                + "everything it will do and ask them once. It answers at once with a batch_id and the rows it refused. One bad row "
                                + "does not stop the others, and temporary errors are tried again by themselves. " + ROWS,
                        start, this::start),
                read(McpBatchOps.GET, "See a batch of changes",
                        "How a batch is going: the state of each row, new codes, and why a row was not saved. It does not count toward the "
                                + "limit of the other tools.",
                        id, args -> batches.getObject().get(requiredText(args, "batch_id"))),
                writeOrReflections(McpBatchOps.RETRY, "Retry a batch of changes",
                        "Tries the rows of an ended batch again that failed for a passing reason, or were left out because their parent "
                                + "failed. Rows with a wrong value need a new batch. Ask the user before calling.",
                        id, args -> batches.getObject().retry(requiredText(args, "batch_id"))),
                writeOrReflections(McpBatchOps.CANCEL, "Stop a batch of changes",
                        "Stops the rows that have not started. Rows already saved stay and can be undone with undo_change.",
                        id, args -> batches.getObject().cancel(requiredText(args, "batch_id"))));
    }

    private static Map<String, Object> rowKeys() {
        Map<String, Object> keys = new LinkedHashMap<>(McpTimelineTools.rowKeys());
        keys.put("tool", prop("string", "Instead of the other keys: the name of a tool that changes the plan."));
        keys.put("input", prop("object", "With tool: what that tool takes. new:<ref> may stand for the code or id of an earlier row."));
        return keys;
    }

    private Object start(JsonNode args) {
        String requestId = McpArgs.optionalText(args, McpBatchOps.REQUEST_ID);
        if (requestId != null && requestId.length() > McpToolService.MAX_REQUEST_ID) {
            throw new McpToolException("request_id has at most " + McpToolService.MAX_REQUEST_ID + " characters.");
        }
        return batches.getObject().start(ops.getObject().expand(McpBatchOps.START, args, null), requestId);
    }
}
