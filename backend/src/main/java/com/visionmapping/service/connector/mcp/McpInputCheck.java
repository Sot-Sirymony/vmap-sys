package com.visionmapping.service.connector.mcp;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import tools.jackson.databind.JsonNode;

/**
 * V147 (FR-147-01, FR-147-02, D-147-3): refuses a field a tool does not know.
 * Before V147 it was ignored in silence, so a mistyped name looked like a saved
 * change. The allowed names come from the tool's own input schema.
 */
final class McpInputCheck {

    private McpInputCheck() {
    }

    /** Every field of a tool call, also inside its lists and objects. */
    static void check(McpTool tool, JsonNode input) {
        check(tool.inputSchema(), input, tool.name(), true);
    }

    /** Only the call's own fields: the rows of a batch are checked one by one, so one bad row does not stop the others. */
    static void checkTop(McpTool tool, JsonNode input) {
        check(tool.inputSchema(), input, tool.name(), false);
    }

    /** One object against the properties of a schema. */
    static void checkFields(Collection<String> allowed, JsonNode input, String where) {
        List<String> unknown = new ArrayList<>();
        if (input.isObject()) {
            input.properties().forEach(entry -> {
                if (!allowed.contains(entry.getKey()) && !McpBatchOps.REQUEST_ID.equals(entry.getKey())) {
                    unknown.add(entry.getKey());
                }
            });
        }
        if (!unknown.isEmpty()) {
            TreeSet<String> names = new TreeSet<>(allowed);
            names.remove(McpBatchOps.REQUEST_ID);
            throw new McpToolException("Nothing was saved: " + where + " has no field named " + String.join(", ", unknown) + ". "
                    + (names.isEmpty() ? "It takes no fields." : "Fields: " + String.join(", ", names) + "."));
        }
    }

    @SuppressWarnings("unchecked")
    private static void check(Map<String, Object> schema, JsonNode input, String where, boolean deep) {
        if (!(schema.get("properties") instanceof Map<?, ?> found) || !input.isObject()) {
            // An object with no list of its own, such as fields, is checked by the tool that reads it.
            return;
        }
        Map<String, Object> properties = (Map<String, Object>) found;
        checkFields(properties.keySet(), input, where);
        if (!deep) {
            return;
        }
        input.properties().forEach(entry -> {
            if (!(properties.get(entry.getKey()) instanceof Map<?, ?> inner)) {
                return;
            }
            JsonNode value = entry.getValue();
            if (value.isArray() && inner.get("items") instanceof Map<?, ?> items) {
                int number = 0;
                for (JsonNode each : value) {
                    number++;
                    check((Map<String, Object>) items, each, entry.getKey() + " " + number + " of " + where, true);
                }
            } else {
                check((Map<String, Object>) inner, value, entry.getKey() + " of " + where, true);
            }
        });
    }
}
