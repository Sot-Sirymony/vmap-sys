package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.BiFunction;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * V149 (FR-149-02 to 06, D-149-2): one Build my plan draft as a tree, changed
 * one item at a time. Only the fields Claude sends are touched, so what it does
 * not see (a cost typed in the app, the AI's own marks) is kept as it was.
 */
final class McpPlanDraftEditor {

    static final int MAX_ITEMS_AT_ONCE = 25;

    /** The lists of a draft and of its items. */
    static final String GOALS = "goals";
    static final String STEPS = "steps";
    static final String TASKS = "tasks";
    static final String RISKS = "risks";
    static final String HELPERS = "helpers";

    /** What Claude does not see: money (BR-134-2) and the page's own bookkeeping. */
    private static final List<String> HIDDEN = List.of("estimatedCost", "requestId", "edited", "locked", "ideas");

    /** One field Claude may set: its name in the draft and how its value is read and checked. */
    record Field(String camel, BiFunction<JsonNode, String, @Nullable Object> read) {
    }

    private static Field text(String camel) {
        return new Field(camel, McpArgs::optionalText);
    }

    private static Field date(String camel) {
        return new Field(camel, McpArgs::optionalDate);
    }

    private static Field flag(String camel) {
        return new Field(camel, McpArgs::optionalBoolean);
    }

    private static <E extends Enum<E>> Field choice(String camel, Class<E> type) {
        return new Field(camel, (args, name) -> McpArgs.optionalEnum(args, name, type));
    }

    private static final Field HOURS = new Field("estimatedHours", McpArgs::optionalNumber);

    static final Map<String, Field> GOAL_FIELDS = fields(Map.entry("title", text("title")),
            Map.entry("description", text("description")), Map.entry("success_criteria", text("successCriteria")),
            Map.entry("target_date", date("targetDate")), Map.entry("priority", choice("priority", Priority.class)),
            Map.entry("moonshot", flag("moonshot")));

    static final Map<String, Field> STEP_FIELDS = fields(Map.entry("title", text("title")),
            Map.entry("description", text("description")), Map.entry("owner", text("owner")),
            Map.entry("target_date", date("targetDate")), Map.entry("priority", choice("priority", Priority.class)),
            Map.entry("complex", flag("complex")), Map.entry("resources", text("resources")),
            Map.entry("estimated_hours", HOURS), Map.entry("starts_after", text("startsAfterKey")),
            Map.entry("gap_kind", text("gapKind")), Map.entry("make_complex", flag("makeComplex")));

    static final Map<String, Field> TASK_FIELDS = fields(Map.entry("title", text("title")),
            Map.entry("owner", text("owner")), Map.entry("due_date", date("dueDate")),
            Map.entry("priority", choice("priority", Priority.class)), Map.entry("estimated_hours", HOURS),
            Map.entry("status", choice("status", WorkStatus.class)), Map.entry("blocker_reason", text("blockerReason")));

    static final Map<String, Field> RISK_FIELDS = fields(Map.entry("title", text("title")),
            Map.entry("description", text("description")), Map.entry("obstacle_type", choice("obstacleType", ObstacleType.class)),
            Map.entry("severity", choice("severity", Severity.class)), Map.entry("solution", text("solution")),
            Map.entry("on", text("linkKey")), Map.entry("helper", text("helperKey")));

    static final Map<String, Field> HELPER_FIELDS = fields(Map.entry("role", text("role")), Map.entry("name", text("name")),
            Map.entry("support_type", choice("supportType", PartnerSupportType.class)), Map.entry("on", text("linkKey")));


    @SafeVarargs
    private static Map<String, Field> fields(Map.Entry<String, Field>... entries) {
        Map<String, Field> map = new LinkedHashMap<>();
        for (Map.Entry<String, Field> entry : entries) {
            map.put(entry.getKey(), entry.getValue());
        }
        return map;
    }

    /** An item found by its key, with the list it sits in. */
    record Found(String list, ObjectNode item, ArrayNode siblings, int index) {
    }

    private final ObjectMapper mapper;
    private final ObjectNode root;

    McpPlanDraftEditor(ObjectMapper mapper, @Nullable PlanDraftContent content) {
        this.mapper = mapper;
        this.root = content == null ? mapper.createObjectNode() : (ObjectNode) mapper.valueToTree(content);
    }

    ObjectNode root() {
        return root;
    }

    /** The list under a node, made when it is not there yet. */
    static ArrayNode list(ObjectNode parent, String name) {
        return parent.get(name) instanceof ArrayNode array ? array : parent.putArray(name);
    }

    Found find(String key) {
        Found found = search(root, GOALS, key);
        if (found == null) {
            found = search(root, RISKS, key);
        }
        if (found == null) {
            found = search(root, HELPERS, key);
        }
        if (found == null) {
            throw McpToolException.notFound("No item of this draft has the key \"" + key + "\". Use get_record to see the keys.");
        }
        return found;
    }

    /** An item of one list by its key, such as the goal a new step goes under. */
    ObjectNode require(String key, String list, String label) {
        Found found = find(key);
        if (!found.list().equals(list)) {
            throw new McpToolException("\"" + key + "\" is not a " + label + " of this draft.");
        }
        return found.item();
    }

    @Nullable
    private static Found search(ObjectNode parent, String name, String key) {
        if (!(parent.get(name) instanceof ArrayNode array)) {
            return null;
        }
        for (int index = 0; index < array.size(); index++) {
            if (!(array.get(index) instanceof ObjectNode item)) {
                continue;
            }
            if (key.equals(item.path("key").asString(""))) {
                return new Found(name, item, array, index);
            }
            String below = below(name);
            Found found = below == null ? null : search(item, below, key);
            if (found != null) {
                return found;
            }
        }
        return null;
    }

    @Nullable
    private static String below(String list) {
        if (GOALS.equals(list)) {
            return STEPS;
        }
        return STEPS.equals(list) ? TASKS : null;
    }

    static Map<String, Field> fieldsOf(String list) {
        return switch (list) {
            case GOALS -> GOAL_FIELDS;
            case STEPS -> STEP_FIELDS;
            case TASKS -> TASK_FIELDS;
            case RISKS -> RISK_FIELDS;
            default -> HELPER_FIELDS;
        };
    }

    /** Writes only the fields sent; "" or null takes an optional value away. */
    void apply(ObjectNode item, JsonNode sent, Map<String, Field> allowed) {
        sent.properties().forEach(entry -> {
            Field field = allowed.get(entry.getKey());
            if (field == null) {
                return;
            }
            Object value = field.read().apply(sent, entry.getKey());
            if (value == null) {
                item.remove(field.camel());
            } else {
                item.set(field.camel(), mapper.valueToTree(value));
            }
        });
    }

    /** A new item with its key, added to a list. */
    ObjectNode add(ArrayNode list, String prefix) {
        ObjectNode item = list.addObject();
        item.put("key", prefix + "-" + UUID.randomUUID().toString().substring(0, 12));
        return item;
    }

    PlanDraftContent content() {
        return mapper.treeToValue(root, PlanDraftContent.class);
    }

    /** The draft as Claude reads it: snake_case names, no empty value and nothing of {@link #HIDDEN}. */
    static Object readable(JsonNode node) {
        if (node instanceof ObjectNode object) {
            Map<String, Object> map = new LinkedHashMap<>();
            object.properties().forEach(entry -> {
                JsonNode value = entry.getValue();
                boolean empty = value.isNull() || (value.isArray() && value.isEmpty())
                        || (value.isBoolean() && !value.booleanValue()) || (value.isString() && value.asString("").isEmpty());
                if (!HIDDEN.contains(entry.getKey()) && !empty) {
                    map.put(McpSupport.snake(entry.getKey()), readable(value));
                }
            });
            return map;
        }
        if (node instanceof ArrayNode array) {
            List<Object> items = new ArrayList<>();
            array.forEach(each -> items.add(readable(each)));
            return items;
        }
        return node;
    }
}
