package com.visionmapping.service.connector.mcp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.JsonNode;

/**
 * V72.1: the argument and schema helpers every connector tool uses. Tool
 * arguments are snake_case JSON, as Claude sends them.
 */
final class McpArgs {

    static final int MAX_LIST = 50;

    private McpArgs() {
    }

    // ------------------------------------------------------------------ schemas

    static Map<String, Object> schema(Map<String, Object> properties, List<String> required) {
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("type", "object");
        schema.put("properties", new TreeMap<>(properties));
        if (!required.isEmpty()) {
            schema.put("required", required);
        }
        schema.put("additionalProperties", false);
        return schema;
    }

    static Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }

    /** V147: the words many fields share. */
    static Map<String, Object> rankProp() {
        return prop("string", "One letter, A (first) to Z; \"\" clears it.");
    }

    static Map<String, Object> enumProp(String description, List<String> values) {
        return Map.of("type", "string", "description", description, "enum", values);
    }

    /** V147: a choice that may also be "", which clears it. */
    static Map<String, Object> clearableEnum(String description, List<String> values) {
        return enumProp(description, Stream.concat(values.stream(), Stream.of("")).toList());
    }

    static Map<String, Object> arrayProp(String description, int max, Map<String, Object> items) {
        return Map.of("type", "array", "minItems", 1, "maxItems", max, "description", description, "items", items);
    }

    static List<String> names(Enum<?>[] values) {
        return Stream.of(values).map(Enum::name).toList();
    }

    // ---------------------------------------------------------------- arguments

    static String requiredText(JsonNode args, String name) {
        String value = optionalText(args, name);
        if (value == null) {
            throw new McpToolException("\"" + name + "\" is needed.");
        }
        return value;
    }

    @Nullable
    static String optionalText(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node == null || node.isNull()) {
            return null;
        }
        String value = node.asString("").strip();
        return value.isEmpty() ? null : value;
    }

    /** True when Claude sent the argument at all, even as null or "", which clears an optional field. */
    static boolean sent(JsonNode args, String name) {
        return args.has(name);
    }

    static Long requiredLong(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node != null && node.canConvertToLong()) {
            return node.asLong(0);
        }
        Long parsed = node == null ? null : parseId(node.asString(""));
        if (parsed == null) {
            throw new McpToolException("\"" + name + "\" must be a number.");
        }
        return parsed;
    }

    @Nullable
    static Integer optionalInt(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.canConvertToInt()) {
            throw new McpToolException("\"" + name + "\" must be a whole number.");
        }
        return node.asInt(0);
    }

    @Nullable
    static BigDecimal optionalNumber(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isNumber()) {
            return node.decimalValue();
        }
        if (node.isString() && node.asString("").isBlank()) {
            return null;
        }
        try {
            return new BigDecimal(node.asString("").strip());
        } catch (NumberFormatException notNumber) {
            throw new McpToolException("\"" + name + "\" must be a number.");
        }
    }

    @Nullable
    static Boolean optionalBoolean(JsonNode args, String name) {
        JsonNode node = args.get(name);
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isBoolean()) {
            return node.booleanValue();
        }
        String value = node.asString("").strip().toLowerCase(Locale.ROOT);
        if ("true".equals(value) || "false".equals(value)) {
            return Boolean.valueOf(value);
        }
        throw new McpToolException("\"" + name + "\" must be true or false.");
    }

    @Nullable
    static LocalDate optionalDate(JsonNode args, String name) {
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
    static <E extends Enum<E>> E optionalEnum(JsonNode args, String name, Class<E> type) {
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

    /** A letter rank is one capital letter; "" or null clears it. */
    @Nullable
    static String letterRank(JsonNode args, String name) {
        String value = optionalText(args, name);
        if (value == null) {
            return null;
        }
        String upper = value.toUpperCase(Locale.ROOT);
        if (!upper.matches("^[A-Z]$")) {
            throw new McpToolException("\"" + name + "\" must be one letter, A to Z.");
        }
        return upper;
    }

    @Nullable
    static Long parseId(String ref) {
        try {
            return Long.valueOf(ref.strip());
        } catch (NumberFormatException notNumber) {
            return null;
        }
    }

    // ------------------------------------------------------------------ answers

    @Nullable
    static String text(@Nullable Object value) {
        return value == null ? null : value.toString();
    }

    static Map<String, Object> capped(String key, List<Map<String, Object>> items) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(key, items.size() > MAX_LIST ? items.subList(0, MAX_LIST) : items);
        answer.put("count", items.size());
        if (items.size() > MAX_LIST) {
            answer.put("note", "Only the first " + MAX_LIST + " of " + items.size() + " are shown. Narrow the request.");
        }
        return answer;
    }
}
