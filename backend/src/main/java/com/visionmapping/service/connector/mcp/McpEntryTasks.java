package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.prop;

import com.visionmapping.dto.response.GrowthResponses.EntryTaskResponse;
import com.visionmapping.entity.enums.EntryTaskKind;
import com.visionmapping.service.EntryTaskService;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V107 (FR-107-11 to FR-107-15) through the connector: the task a setback, fear, criticism or weekly chain action led
 * to. The link is made by {@link EntryTaskService}, as in the app, so neither the entry's words nor the task change.
 */
@Component
@RequiredArgsConstructor
class McpEntryTasks {

    static final String ACTION = "link_task";
    static final String UNDO = "Run link_task again with previous_task from this answer, or \"\" when it had none.";
    private static final String TASK = "task";

    private final EntryTaskService entryTasks;
    private final McpSupport support;

    /** The action for a kind whose record is the entry itself. */
    McpCatalogKind.Action linkAction(EntryTaskKind kind) {
        return McpCatalogHelp.onRecord(ACTION, "Remembers the task this entry led to; task \"\" forgets it (V107).",
                Map.of(TASK, taskInput()), List.of(TASK), UNDO, (id, in) -> link(kind, id, in));
    }

    /** The action for the weekly chain actions, which have no record of their own in the catalogue. */
    McpCatalogKind.Action linkWeekAction() {
        return McpCatalogHelp.onKind(ACTION, "Remembers the task a week's chain action led to; task \"\" forgets it (V107).",
                Map.of("week_action_id", prop("integer", "The week action's id, from the plan's week_action_id."),
                        TASK, taskInput()),
                List.of("week_action_id", TASK), UNDO,
                (ignored, in) -> link(EntryTaskKind.WEEK_ACTION, McpArgs.requiredLong(in, "week_action_id"), in));
    }

    /** One entry's task, for get_record. */
    Object linked(EntryTaskKind kind, Long entryId) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(TASK, of(kind, entryId));
        return answer;
    }

    /** Every week action that has a task. */
    Object linkedWeekActions() {
        return entryTasks.tasks(EntryTaskKind.WEEK_ACTION).stream().map(link -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("week_action_id", link.entryId());
            row.put(TASK, row(link));
            return row;
        }).toList();
    }

    private static Map<String, Object> taskInput() {
        return prop("string", "The task's code, such as T-004, or its id; \"\" removes the link.");
    }

    private Object link(EntryTaskKind kind, Long entryId, JsonNode in) {
        Map<String, Object> previous = of(kind, entryId);
        String ref = in.path(TASK).asString("").strip();
        Long taskId = ref.isEmpty() ? null : support.records().id(support.records().find(McpKind.TASK, ref));
        entryTasks.setTask(kind, entryId, taskId);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(TASK, of(kind, entryId));
        answer.put("previous_task", previous == null ? null : previous.get("code"));
        return answer;
    }

    private Map<String, Object> of(EntryTaskKind kind, Long entryId) {
        return entryTasks.tasks(kind).stream().filter(link -> link.entryId().equals(entryId)).findFirst()
                .map(this::row).orElse(null);
    }

    private Map<String, Object> row(EntryTaskResponse link) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("code", support.records().code(support.records().find(McpKind.TASK, String.valueOf(link.taskId()))));
        row.put("title", link.title());
        row.put("status", link.status());
        row.put("due_date", link.dueDate() == null ? null : link.dueDate().toString());
        row.put("archived", link.archived());
        return row;
    }
}
