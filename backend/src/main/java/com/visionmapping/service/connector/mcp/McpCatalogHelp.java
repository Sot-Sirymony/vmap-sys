package com.visionmapping.service.connector.mcp;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.function.Function;

/** V73: small helpers the catalogue contributors share. */
final class McpCatalogHelp {

    static final String NOT_UNDONE = "Not undone by undo_change; change it back in the app or with another action.";
    static final int MAX_PARENTS = 200;

    private McpCatalogHelp() {
    }

    /** An action on one record. */
    static McpCatalogKind.Action onRecord(String name, String description, Map<String, Object> inputs, List<String> required,
                                          String undoNote, BiFunction<Long, JsonNode, Object> run) {
        return new McpCatalogKind.Action(name, description, inputs, required, true, undoNote, run);
    }

    /** An action on the kind, with no record id. */
    static McpCatalogKind.Action onKind(String name, String description, Map<String, Object> inputs, List<String> required,
                                        String undoNote, BiFunction<Long, JsonNode, Object> run) {
        return new McpCatalogKind.Action(name, description, inputs, required, false, undoNote, run);
    }

    static Map<String, McpCatalogKind.Action> actions(McpCatalogKind.Action... actions) {
        Map<String, McpCatalogKind.Action> map = new java.util.LinkedHashMap<>();
        for (McpCatalogKind.Action action : actions) {
            map.put(action.name(), action);
        }
        return map;
    }

    /** The records of every parent, when the app lists them one parent at a time. */
    static <T> List<T> across(List<Long> parentIds, Function<Long, List<T>> perParent) {
        List<T> all = new ArrayList<>();
        parentIds.stream().limit(MAX_PARENTS).forEach(id -> all.addAll(perParent.apply(id)));
        return all;
    }

    /** One record as a list, or none. */
    static List<Object> one(Object record) {
        return record == null ? List.of() : List.of(record);
    }

    static String text(JsonNode inputs, String name) {
        String value = McpArgs.optionalText(inputs, name);
        if (value == null) {
            throw new McpToolException("Give " + name + " in inputs.");
        }
        return value;
    }
}
