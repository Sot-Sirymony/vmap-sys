package com.visionmapping.service.connector.mcp;

import java.lang.reflect.RecordComponent;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.NullNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * V72.1 (FR-72.1-01 to 06, 19 to 23): partial edits. The full request is
 * built from the record's current response, then only the fields Claude sent
 * change, so an edit never clears what it did not name. The fields compared
 * before and after are stored for undo (FR-72.1-33).
 */
@Component
public class McpRecordMerge {

    /**
     * Request fields a response does not carry, with the value an edit sends:
     * each is safe as null on an edit, so it is left null.
     */
    static final Map<String, String> FILLED = Map.of(
            "ReviewRequest.gratitudeNote", "null: an edit adds no new gratitude entry",
            "HelperRequest.alsoAddAsPartner", "null: an edit makes no new partner",
            "TaskItemRequest.changeNote", "null unless Claude sends a note for the change");

    /**
     * V147 (FR-147-14): on these fields the app reads null as "keep what is saved". An edit, or an undo,
     * that sets one to nothing sends the value the app clears it with.
     */
    static final Map<String, Object> CLEARED_BY = Map.ofEntries(
            Map.entry("GoalRequest.visionAreaId", 0L),
            Map.entry("VisionStepRequest.resources", ""),
            Map.entry("VisionStepRequest.gapKind", ""),
            Map.entry("VisionStepRequest.startsAfterStepId", 0L),
            Map.entry("TaskItemRequest.plannedWeek", ""),
            Map.entry("PartnerRequest.brings", ""),
            Map.entry("PartnerRequest.iOffer", ""),
            Map.entry("CommunicationMessageRequest.theirLoss", ""),
            Map.entry("CommunicationMessageRequest.myProof", ""),
            Map.entry("CommunicationMessageRequest.result", ""),
            Map.entry("CommunicationMessageRequest.nextStep", ""),
            Map.entry("ReviewRequest.topVerseId", 0L),
            Map.entry("ReviewRequest.nextWeekFocus", ""));

    private final ObjectMapper mapper;

    public McpRecordMerge(ObjectMapper objectMapper) {
        this.mapper = objectMapper.rebuild().disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();
    }

    /** The request for {@code current} with {@code changes} (camelCase request field → value) laid over it. */
    public <Q> Q merge(Object current, Class<Q> requestType, Map<String, ?> changes) {
        ObjectNode node = mapper.valueToTree(current);
        changes.forEach((field, value) -> {
            JsonNode json = value instanceof JsonNode given ? given : mapper.valueToTree(value);
            Object cleared = json.isNull() ? CLEARED_BY.get(requestType.getSimpleName() + "." + field) : null;
            node.set(field, cleared == null ? json : mapper.valueToTree(cleared));
        });
        try {
            return mapper.treeToValue(node, requestType);
        } catch (JacksonException wrongShape) {
            throw new McpToolException(wrongForm(wrongShape));
        }
    }

    /** V90: said in words the person can read too, since it is shown in the table of a batch. */
    private static String wrongForm(JacksonException error) {
        String field = error.getPath().isEmpty() ? null : error.getPath().get(error.getPath().size() - 1).getPropertyName();
        String name = field == null ? "A value" : McpSupport.snake(field);
        if (error instanceof tools.jackson.databind.exc.InvalidFormatException format) {
            boolean date = java.time.temporal.Temporal.class.isAssignableFrom(format.getTargetType());
            return name + ": \"" + format.getValue() + "\" is not " + (date ? "a date like 2027-05-31." : "one of the allowed values.");
        }
        return name + " has the wrong form.";
    }

    /** The request field names of a request type, for {@link #diff}. */
    public static List<String> fields(Class<?> requestType) {
        return java.util.Arrays.stream(requestType.getRecordComponents()).map(RecordComponent::getName).toList();
    }

    /** The fields whose value differs between two responses: before values and after values. */
    public Diff diff(Object before, Object after, List<String> fields) {
        JsonNode old = mapper.valueToTree(before);
        JsonNode now = mapper.valueToTree(after);
        Map<String, JsonNode> was = new LinkedHashMap<>();
        Map<String, JsonNode> is = new LinkedHashMap<>();
        for (String field : fields) {
            JsonNode a = old.path(field).isMissingNode() ? NullNode.getInstance() : old.get(field);
            JsonNode b = now.path(field).isMissingNode() ? NullNode.getInstance() : now.get(field);
            if (!same(a, b)) {
                was.put(field, a);
                is.put(field, b);
            }
        }
        return new Diff(was, is);
    }

    /** One response field as JSON, null when absent. */
    public JsonNode value(Object response, String field) {
        JsonNode node = mapper.valueToTree(response).get(field);
        return node == null ? NullNode.getInstance() : node;
    }

    public JsonNode tree(Object value) {
        return mapper.valueToTree(value);
    }

    public String write(@Nullable Object value) {
        try {
            return mapper.writeValueAsString(value);
        } catch (JacksonException cannot) {
            throw new IllegalStateException("Cannot write the change values", cannot);
        }
    }

    public JsonNode read(@Nullable String json) {
        if (json == null || json.isBlank()) {
            return mapper.createObjectNode();
        }
        try {
            return mapper.readTree(json);
        } catch (JacksonException cannot) {
            throw new IllegalStateException("Cannot read the stored change values", cannot);
        }
    }

    /**
     * Two JSON values are the same, treating 5 and 5.00 as one number, also
     * inside lists and objects: a stored value is read back with narrower number
     * types than a fresh one (V152).
     */
    static boolean same(JsonNode a, JsonNode b) {
        if (a.isNumber() && b.isNumber()) {
            return a.decimalValue().compareTo(b.decimalValue()) == 0;
        }
        if (a.isArray() && b.isArray()) {
            return a.size() == b.size() && java.util.stream.IntStream.range(0, a.size()).allMatch(i -> same(a.get(i), b.get(i)));
        }
        if (a.isObject() && b.isObject()) {
            return a.size() == b.size() && a.properties().stream()
                    .allMatch(entry -> b.has(entry.getKey()) && same(entry.getValue(), b.get(entry.getKey())));
        }
        return a.equals(b);
    }

    /**
     * V151 (FR-151-14): the same, for one named field. An obstacle's helpers are compared by what a person sets:
     * the day asked and the follow-up action are kept by the app itself.
     */
    static boolean sameField(String field, JsonNode a, JsonNode b) {
        if (!"helpers".equals(field) || !a.isArray() || !b.isArray()) {
            return same(a, b);
        }
        return links(a).equals(links(b));
    }

    private static List<List<String>> links(JsonNode helpers) {
        List<List<String>> links = new java.util.ArrayList<>();
        helpers.forEach(link -> links.add(List.of(link.path("helperId").asString(""), link.path("helpStatus").asString(""),
                link.path("note").asString(""))));
        return links;
    }

    /** What a change set: the same fields, before and after. */
    public record Diff(Map<String, JsonNode> before, Map<String, JsonNode> after) {

        public Diff {
            before = com.visionmapping.util.Copies.map(before);
            after = com.visionmapping.util.Copies.map(after);
        }

        public boolean isEmpty() {
            return after.isEmpty();
        }
    }
}
