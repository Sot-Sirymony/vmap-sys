package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.response.AssistantResponses.Field;
import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import com.visionmapping.service.connector.mcp.McpBatchTools;
import com.visionmapping.service.connector.mcp.McpTool;
import com.visionmapping.service.connector.mcp.McpToolService;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V83 (FR-83-25): the MCP tools the assistant may use, in the groups an admin
 * switches on, with the plain words the chat shows for each (FR-83-19, FR-83-24:
 * tool names are never shown).
 */
@Component
@RequiredArgsConstructor
public class AssistantToolCatalog {

    public static final String PLAN_READ = "PLAN_READ";
    public static final String PLAN_CHANGES = "PLAN_CHANGES";
    public static final String TODAY = "TODAY";
    public static final String RECORDS = "RECORDS";
    public static final String INSIGHTS = "INSIGHTS";
    public static final String ARCHIVE = "ARCHIVE";
    public static final List<String> GROUPS = List.of(PLAN_READ, PLAN_CHANGES, TODAY, RECORDS, INSIGHTS, ARCHIVE);

    static final String PREVIEW = "preview_plan_changes";
    static final String APPLY = "apply_plan_changes";
    static final String GET_ITEM = "get_item";

    private static final Map<String, String> GROUP_OF = Map.ofEntries(
            Map.entry("get_plan", PLAN_READ), Map.entry("list_dreams", PLAN_READ), Map.entry("find_items", PLAN_READ),
            Map.entry(GET_ITEM, PLAN_READ), Map.entry("list_blocked", PLAN_READ), Map.entry("list_late", PLAN_READ),
            Map.entry("list_helpers_and_partners", PLAN_READ), Map.entry("list_date_problems", PLAN_READ),
            Map.entry("list_my_changes", PLAN_READ),
            Map.entry("get_today", TODAY), Map.entry("add_to_today", TODAY), Map.entry("set_today", TODAY),
            Map.entry("close_day", TODAY),
            Map.entry("describe_kinds", RECORDS), Map.entry("list_records", RECORDS), Map.entry("get_record", RECORDS),
            Map.entry("add_record", RECORDS), Map.entry("update_record", RECORDS), Map.entry("run_action", RECORDS),
            Map.entry("export_file", RECORDS),
            Map.entry("get_insight", INSIGHTS),
            Map.entry("archive_item", ARCHIVE), Map.entry("restore_item", ARCHIVE),
            Map.entry("set_visibility", PLAN_CHANGES));

    /** The words of a status line while a tool runs (FR-83-19); the app translates them. */
    private static final Map<String, String> LABELS = Map.ofEntries(
            Map.entry("get_plan", "Reading your plan"), Map.entry("list_dreams", "Looking up your dreams"),
            Map.entry("find_items", "Searching your plan"), Map.entry(GET_ITEM, "Reading an item"),
            Map.entry("list_blocked", "Looking up blocked items"), Map.entry("list_late", "Looking up late tasks"),
            Map.entry("list_helpers_and_partners", "Looking up helpers and partners"),
            Map.entry("list_date_problems", "Checking your dates"), Map.entry("list_my_changes", "Looking up recent changes"),
            Map.entry("get_today", "Reading your day"), Map.entry("describe_kinds", "Looking up record kinds"),
            Map.entry("list_records", "Looking up your records"), Map.entry("get_record", "Reading a record"),
            Map.entry("export_file", "Preparing a file"), Map.entry("get_insight", "Checking your progress"),
            Map.entry(PREVIEW, "Preparing a preview"));
    static final String CHANGE_LABEL = "Preparing a change";
    static final String UNKNOWN_LABEL = "Looking things up";

    /**
     * D-83-7: the tools that load at once when the rest wait for the tool search. The common changes load at once
     * too, so a request such as "create a vision area named ABC" never depends on Claude searching first.
     */
    public static final List<String> ALWAYS_LOADED = List.of("list_dreams", "find_items", GET_ITEM, "get_plan", "get_today",
            "list_late", PREVIEW, "add_vision_area", "add_dream", "add_goal", "add_step", "add_task", "update_task");

    /** Keys that name the item a change is about. */
    private static final List<String> ITEM_KEYS = List.of("task", "step", "goal", "dream", "item", "code", "vision_area",
            "obstacle", "helper", "partner", "message", "review", "ref");
    static final Pattern CODE = Pattern.compile("^[A-Z]{1,3}-\\d{1,6}$");
    private static final DateTimeFormatter SHORT_DATE = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);

    private final McpToolService tools;

    public static String group(McpTool tool) {
        return GROUP_OF.getOrDefault(tool.name(), tool.write() ? PLAN_CHANGES : PLAN_READ);
    }

    /** FR-83-02: reads run at once; a preview changes nothing, so it runs too. Everything else waits for approval. */
    public static boolean runsFreely(McpTool tool) {
        return !tool.write() || PREVIEW.equals(tool.name());
    }

    public static String label(McpTool tool) {
        return LABELS.getOrDefault(tool.name(), runsFreely(tool) ? UNKNOWN_LABEL : CHANGE_LABEL);
    }

    /** V84 (FR-84-07): the line of a stored call, by its tool's name. */
    public static String label(String toolName) {
        if (AssistantToolLoop.FILL_FORM.equals(toolName)) {
            return AssistantToolLoop.FORM_LABEL;
        }
        return LABELS.getOrDefault(toolName, UNKNOWN_LABEL);
    }

    /** The tools in the groups an admin allows, in a stable order so the cached prompt stays the same. */
    public List<McpTool> allowed(Collection<String> groups) {
        Set<String> on = Set.copyOf(groups);
        // V90: the assistant gathers changes into its own table, so it does not start or follow batches itself.
        return tools.all().stream().filter(tool -> on.contains(group(tool)) && !McpBatchOps.BATCH_TOOLS.contains(tool.name()))
                .sorted(java.util.Comparator.comparing(McpTool::name)).toList();
    }

    @Nullable
    public McpTool find(String name) {
        return tools.find(name);
    }

    public static List<ClaudeClient.ToolDef> definitions(List<McpTool> allowed) {
        return allowed.stream().map(tool -> PREVIEW.equals(tool.name())
                ? new ClaudeClient.ToolDef(PREVIEW, PLAN_MANY, McpBatchTools.changes())
                : new ClaudeClient.ToolDef(tool.name(), tool.description(), schema(tool))).toList();
    }

    /** V90: preview_plan_changes in the chat. */
    static final String PLAN_MANY = "Puts up to 200 changes in the table the person approves, in one call: the best way to add or change "
            + "more than 3 items. Items whose title already exists under the same parent are skipped. " + McpBatchTools.ROWS;

    /** V90 (FR-90-02): a new item takes a ref, so later calls can add under it; the request id is not Claude's here. */
    @SuppressWarnings("unchecked")
    private static Map<String, Object> schema(McpTool tool) {
        if (!tool.write()) {
            return tool.inputSchema();
        }
        Map<String, Object> schema = new LinkedHashMap<>(tool.inputSchema());
        Map<String, Object> properties = new LinkedHashMap<>((Map<String, Object>) schema.getOrDefault("properties", Map.of()));
        properties.remove("request_id");
        if (tool.name().startsWith("add_") || "draft_message".equals(tool.name())) {
            properties.put("ref", Map.of("type", "string", "description", "Optional: a short name for this new item. Later calls can "
                    + "use new:<ref> wherever its code or id goes."));
        }
        schema.put("properties", properties);
        return schema;
    }

    /** The item codes a tool input names, such as T-014, for the status line (FR-83-20). */
    public static List<String> codes(Map<String, Object> input) {
        List<String> codes = new ArrayList<>();
        input.values().forEach(value -> {
            if (value instanceof String text && CODE.matcher(text).matches() && !codes.contains(text)) {
                codes.add(text);
            }
        });
        return codes;
    }

    /** The code of the item a change is about, or null for a new item. */
    @Nullable
    public static String itemCode(Map<String, Object> input) {
        for (String key : ITEM_KEYS) {
            if (input.get(key) instanceof String text && CODE.matcher(text).matches()) {
                return text;
            }
        }
        return null;
    }

    /**
     * FR-83-08: each field a change sets, with the value it has now (from the
     * item read before) and the new one, such as due date 2 Jan → 9 Jan.
     */
    public static List<Field> fields(Map<String, Object> input, @Nullable JsonNode current) {
        List<Field> fields = new ArrayList<>();
        String itemKey = null;
        for (String key : ITEM_KEYS) {
            if (input.get(key) instanceof String text && CODE.matcher(text).matches()) {
                itemKey = key;
                break;
            }
        }
        for (Map.Entry<String, Object> entry : input.entrySet()) {
            if (entry.getKey().equals(itemKey) || "confirmed".equals(entry.getKey())) {
                continue;
            }
            String before = null;
            if (current != null) {
                JsonNode old = current.get(camel(entry.getKey()));
                if (old == null) {
                    old = current.get(entry.getKey());
                }
                before = old == null || old.isNull() ? null : show(old.isValueNode() ? old.asString("") : old.toString());
            }
            fields.add(new Field(entry.getKey().replace('_', ' '), before, show(entry.getValue())));
        }
        return fields;
    }

    /** One line for the change log and the "Done:" note, such as Update a task T-014 'Call the bank'. */
    public static String summary(String title, @Nullable String code, @Nullable String itemTitle, List<Field> fields) {
        StringBuilder line = new StringBuilder(title);
        if (code != null) {
            line.append(' ').append(code);
        }
        if (itemTitle != null && !itemTitle.isBlank()) {
            line.append(" '").append(itemTitle).append('\'');
        }
        List<String> parts = new ArrayList<>();
        for (Field field : fields) {
            parts.add(field.before() == null ? field.name() + " " + field.after()
                    : field.name() + " " + field.before() + " → " + field.after());
        }
        if (!parts.isEmpty()) {
            line.append(": ").append(String.join(", ", parts));
        }
        return line.length() <= 1000 ? line.toString() : line.substring(0, 997) + "...";
    }

    static String camel(String snake) {
        StringBuilder out = new StringBuilder();
        boolean upper = false;
        for (char c : snake.toCharArray()) {
            if (c == '_') {
                upper = true;
            } else {
                out.append(upper ? Character.toUpperCase(c) : c);
                upper = false;
            }
        }
        return out.toString();
    }

    @Nullable
    static String show(@Nullable Object value) {
        if (value == null) {
            return null;
        }
        String text = value instanceof Map<?, ?> || value instanceof Collection<?> ? json(value) : String.valueOf(value);
        if (text.length() == 10 && text.charAt(4) == '-') {
            try {
                return LocalDate.parse(text).format(SHORT_DATE);
            } catch (DateTimeParseException notADate) {
                // Plain text that only looks like a date.
            }
        }
        return text.length() <= 200 ? text : text.substring(0, 197) + "...";
    }

    private static String json(Object value) {
        if (value instanceof Collection<?> list) {
            return list.size() + (list.size() == 1 ? " item" : " items");
        }
        Map<String, Object> copy = new LinkedHashMap<>();
        ((Map<?, ?>) value).forEach((key, inner) -> copy.put(String.valueOf(key), inner));
        return copy.toString();
    }
}
