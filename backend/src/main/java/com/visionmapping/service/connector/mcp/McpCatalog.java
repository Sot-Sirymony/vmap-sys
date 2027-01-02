package com.visionmapping.service.connector.mcp;

import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.EntityLookup;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.RecordComponent;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * V73 (FR-73-01 to 08): the record catalogue. Every kind any contributor
 * offers, and the work all of them share: checking the scope, finding
 * records, showing them without hidden fields, and adding or changing them
 * through the app's services with the change recorded for undo.
 */
@Component
public class McpCatalog {

    static final String NEEDS_REFLECTIONS = "Claude may not read or write private reflections. To allow it, disconnect in Vision "
            + "Mapping (Account → Connected apps), connect again and tick \"Read and write my private reflections\".";
    static final String NEEDS_CONSENT = "Turn on AI in Settings → AI first: reflections are only shared with an AI when you allow it.";
    static final String NEEDS_CRITICISM = "Claude may not read the criticism log. To allow it, disconnect in Vision Mapping "
            + "(Account → Connected apps), connect again and tick \"Include my criticism log\". Who said it is never shared.";
    static final String NEEDS_SITUATION = "Claude may not use My situation or money. To allow it, disconnect in Vision Mapping "
            + "(Account → Connected apps), connect again and tick \"Read and change My situation and money\".";
    static final String SITUATION_NOT_FOR_ASSISTANT = "The assistant does not receive My situation or money. Open My situation in the app.";
    static final String NEEDS_WRITE = "Claude may only read this plan. To let Claude make changes, connect again and tick "
            + "\"Add and change items in my plan\".";

    private final Map<String, McpCatalogKind> kinds = new LinkedHashMap<>();
    private final McpSupport support;
    private final EntityLookup lookup;

    public McpCatalog(List<McpCatalogContributor> contributors, McpSupport support, EntityLookup lookup) {
        this.support = support;
        this.lookup = lookup;
        contributors.stream().sorted(java.util.Comparator.comparingInt(McpCatalogContributor::order))
                .flatMap(contributor -> contributor.kinds().stream())
                .forEach(kind -> {
                    if (kinds.put(kind.name(), kind) != null) {
                        throw new IllegalStateException("Two catalogue kinds are named " + kind.name());
                    }
                    if (isPlanKind(kind.store())) {
                        throw new IllegalStateException("Catalogue kind " + kind.name() + " stores as a plan kind: " + kind.store());
                    }
                });
        long stores = kinds.values().stream().map(McpCatalogKind::store).distinct().count();
        if (stores != kinds.size()) {
            throw new IllegalStateException("Two catalogue kinds share a store name");
        }
    }

    private static boolean isPlanKind(String store) {
        for (McpKind kind : McpKind.values()) {
            if (kind.name().equals(store)) {
                return true;
            }
        }
        return false;
    }

    public List<McpCatalogKind> all() {
        return List.copyOf(kinds.values());
    }

    /** The kind Claude named, or a refusal that lists the kinds. */
    public McpCatalogKind kind(String name) {
        McpCatalogKind kind = name == null ? null : kinds.get(name.strip().toLowerCase(Locale.ROOT).replace(' ', '_'));
        if (kind == null) {
            throw new McpToolException("Unknown kind \"" + name + "\". Call describe_kinds for the kinds you can use.");
        }
        return kind;
    }

    /** The kind stored under a change's record kind, or null for a plan kind. */
    @Nullable
    public McpCatalogKind byStore(String store) {
        return kinds.values().stream().filter(kind -> kind.store().equals(store)).findFirst().orElse(null);
    }

    // ------------------------------------------------------------------ access

    /** Whether the calling connection may use this kind at all (reflections need their scope). */
    public boolean visible(McpCatalogKind kind) {
        return (!kind.reflection() || hasScope(ConnectorScopes.REFLECTIONS))
                && (kind.extraScope() == null || hasScope(kind.extraScope()));
    }

    /**
     * FR-73-24 to 26, BR-73-03: reflections need their scope and the person's
     * AI consent; other kinds need {@code plan.write} to change. Outside a
     * connector call (Undo in the app) the person acts for themselves.
     */
    public void requireAccess(McpCatalogKind kind, boolean write) {
        boolean assistant = AssistantCallContext.current() != null;
        if (!assistant && !(currentAuthentication() instanceof ConnectorAuthentication)) {
            return;
        }
        if (kind.reflection()) {
            if (!hasScope(ConnectorScopes.REFLECTIONS)) {
                throw McpToolException.notAllowed(assistant ? AssistantNotices.needs(ConnectorScopes.REFLECTIONS) : NEEDS_REFLECTIONS);
            }
            if (kind.extraScope() != null && !hasScope(kind.extraScope())) {
                throw McpToolException.notAllowed(assistant ? AssistantNotices.needs(kind.extraScope()) : NEEDS_CRITICISM);
            }
            if (lookup.currentUser().getAiConsentAt() == null) {
                throw McpToolException.notAllowed(NEEDS_CONSENT);
            }
            return;
        }
        // V150 (FR-150-02): a kind of the plan's own that is private too, with its own permission and the AI consent.
        if (ConnectorScopes.SITUATION.equals(kind.extraScope())) {
            if (!hasScope(ConnectorScopes.SITUATION)) {
                throw McpToolException.notAllowed(assistant ? SITUATION_NOT_FOR_ASSISTANT : NEEDS_SITUATION);
            }
            if (lookup.currentUser().getAiConsentAt() == null) {
                throw McpToolException.notAllowed(NEEDS_CONSENT);
            }
        }
        if (write && !hasScope(ConnectorScopes.PLAN_WRITE)) {
            throw McpToolException.notAllowed(assistant ? AssistantNotices.needs(ConnectorScopes.PLAN_WRITE) : NEEDS_WRITE);
        }
    }

    /** V148 (BR-148-04): a permission one action needs on top of its tool's own. */
    static void requireScope(String scope) {
        if (!scopeAllowed(scope)) {
            throw McpToolException.notAllowed(AssistantCallContext.current() != null ? AssistantNotices.needs(scope)
                    : McpServer.NEEDS_ARCHIVE);
        }
    }

    public boolean hasScope(String scope) {
        return scopeAllowed(scope);
    }

    /** Whether the calling connection holds a scope; outside a connector call the person acts for themselves. */
    static boolean scopeAllowed(String scope) {
        AssistantCallContext.Call assistant = AssistantCallContext.current();
        if (assistant != null) {
            // V83 (FR-83-15): the person's assistant permissions, not a connection's scopes.
            return assistant.scopes().contains(scope);
        }
        Authentication authentication = currentAuthentication();
        return !(authentication instanceof ConnectorAuthentication connector) || connector.hasScope(scope);
    }

    @Nullable
    private static Authentication currentAuthentication() {
        return SecurityContextHolder.getContext().getAuthentication();
    }

    // ------------------------------------------------------------------ finding

    /** The parent's id from a code or id, or null when none was named. */
    @Nullable
    public Long parentId(McpCatalogKind kind, @Nullable String ref) {
        if (ref == null || ref.isBlank()) {
            return null;
        }
        if (kind.parent() == null) {
            throw new McpToolException("A " + kind.label() + " has no parent: leave out parent.");
        }
        return support.records().id(support.records().find(kind.parent(), ref));
    }

    /** A record's id from what Claude sent: an id, a code, a parent's code, or a date. */
    public Long recordId(McpCatalogKind kind, @Nullable String ref) {
        if (kind.key() == McpCatalogKind.Key.SINGLE) {
            return 0L;
        }
        if (ref == null || ref.isBlank()) {
            throw new McpToolException(switch (kind.key()) {
                case DATE -> "Give the date, YYYY-MM-DD, as id.";
                case PARENT -> "Give the " + Objects.requireNonNull(kind.parent()).label() + "'s code or id, as id.";
                default -> "Give the " + kind.label() + "'s id.";
            });
        }
        if (kind.key() == McpCatalogKind.Key.DATE) {
            try {
                return LocalDate.parse(ref.strip()).toEpochDay();
            } catch (DateTimeException notDate) {
                throw new McpToolException("id must be a date, YYYY-MM-DD.");
            }
        }
        if (kind.key() == McpCatalogKind.Key.PARENT) {
            return Objects.requireNonNull(parentId(kind, ref));
        }
        Long id = McpArgs.parseId(ref);
        if (id != null) {
            return id;
        }
        String upper = ref.strip().toUpperCase(Locale.ROOT);
        for (Object item : kind.list().apply(new McpCatalogKind.Query(null, true))) {
            JsonNode node = support.merge().tree(item);
            if (upper.equals(node.path("code").asString(null)) || upper.equals(node.path("referenceCode").asString(null))) {
                return node.path("id").asLong(0);
            }
        }
        throw McpToolException.notFound("No " + kind.label() + " matches \"" + ref + "\". Use list_records to see them.");
    }

    /** One record; a refusal names list_records when it is not found. */
    public Object get(McpCatalogKind kind, Long id) {
        Object found = find(kind, id);
        if (found == null) {
            throw McpToolException.notFound("No " + kind.label() + " has the id " + idText(kind, id) + ". Use list_records to see them.");
        }
        return found;
    }

    @Nullable
    Object find(McpCatalogKind kind, Long id) {
        if (kind.get() != null) {
            return kind.get().apply(id);
        }
        for (Object item : kind.list().apply(new McpCatalogKind.Query(null, true))) {
            if (id.equals(support.merge().tree(item).path("id").asLong(Long.MIN_VALUE))) {
                return item;
            }
        }
        return null;
    }

    static String idText(McpCatalogKind kind, Long id) {
        return kind.key() == McpCatalogKind.Key.DATE ? LocalDate.ofEpochDay(id).toString() : String.valueOf(id);
    }

    // ------------------------------------------------------------------ showing

    /** A record as Claude sees it: no hidden field, snake_case names (FR-73-04, R-73-04). */
    public Map<String, Object> view(McpCatalogKind kind, Object record) {
        JsonNode node = support.merge().tree(record);
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("kind", kind.name());
        if (node.isObject()) {
            node.properties().forEach(entry -> {
                if (!kind.hidden().contains(entry.getKey())) {
                    view.put(McpSupport.snake(entry.getKey()), entry.getValue());
                }
            });
        } else {
            view.put("value", node);
        }
        return view;
    }

    /** The fields Claude may set on a kind: the request's, less the parent and the hidden ones (FR-73-05). */
    public Map<String, String> settable(McpCatalogKind kind) {
        Map<String, String> fields = new LinkedHashMap<>();
        if (kind.requestType() == null) {
            return fields;
        }
        for (RecordComponent component : kind.requestType().getRecordComponents()) {
            String name = component.getName();
            if (!kind.hidden().contains(name) && !name.equals(kind.parentField())) {
                fields.put(McpSupport.snake(name), typeText(component));
            }
        }
        return fields;
    }

    /**
     * FR-73-01: the field's type with its allowed values, read from the request's own validation
     * (an enum, or a {@code @Pattern} that is a plain list such as {@code ^(OPEN|COMPLETE)$}),
     * and whether the app requires it, so Claude can fill it in right the first time.
     */
    static String typeText(RecordComponent component) {
        java.lang.reflect.Method accessor = component.getAccessor();
        boolean required = accessor.isAnnotationPresent(jakarta.validation.constraints.NotNull.class)
                || accessor.isAnnotationPresent(jakarta.validation.constraints.NotBlank.class);
        String text = baseTypeText(component);
        jakarta.validation.constraints.Pattern pattern = accessor.getAnnotation(jakarta.validation.constraints.Pattern.class);
        if (pattern != null && "text".equals(text)) {
            List<String> choices = choices(pattern.regexp());
            if (!choices.isEmpty()) {
                text = "one of " + String.join(", ", choices);
            }
        }
        return required ? text + ", required" : text;
    }

    /** The words of a pattern such as {@code ^(OPEN|COMPLETE)$}; empty when it is not such a plain list. */
    static List<String> choices(String regexp) {
        String inner = regexp;
        if (inner.startsWith("^")) {
            inner = inner.substring(1);
        }
        if (inner.endsWith("$")) {
            inner = inner.substring(0, inner.length() - 1);
        }
        if (inner.startsWith("(") && inner.endsWith(")")) {
            inner = inner.substring(1, inner.length() - 1);
        }
        List<String> words = List.of(inner.split("\\|", -1));
        boolean plain = words.size() > 1 && words.stream().allMatch(word -> !word.isEmpty()
                && word.chars().allMatch(c -> Character.isLetter(c) || c == '_'));
        return plain ? words : List.of();
    }

    private static String baseTypeText(RecordComponent component) {
        Class<?> type = component.getType();
        if (type.isEnum()) {
            return "one of " + String.join(", ", McpArgs.names((Enum<?>[]) type.getEnumConstants()));
        }
        if (List.class.isAssignableFrom(type) && component.getGenericType() instanceof ParameterizedType generic) {
            String item = generic.getActualTypeArguments()[0].getTypeName();
            return "list of " + item.substring(item.lastIndexOf('.') + 1).replace('$', '.');
        }
        if (type == java.time.LocalDate.class) {
            return "date YYYY-MM-DD";
        }
        if (type == java.time.LocalDateTime.class) {
            return "date and time YYYY-MM-DDTHH:MM";
        }
        if (type == Boolean.class || type == boolean.class) {
            return "true or false";
        }
        if (Number.class.isAssignableFrom(type) || type.isPrimitive()) {
            return "number";
        }
        return "text";
    }

    // ------------------------------------------------------------------ changing

    /** Adds a record through the app's service and records it (FR-73-05, FR-73-08). */
    public Object add(String tool, McpCatalogKind kind, @Nullable Long parentId, JsonNode fields) {
        return add(tool, kind, parentId, fields, null);
    }

    /** V74 (FR-74-09): the same, as one row of a saved preview, so one undo takes the whole batch back. */
    public Object add(String tool, McpCatalogKind kind, @Nullable Long parentId, JsonNode fields, @Nullable String batchId) {
        if (!kind.canAdd()) {
            throw new McpToolException("A " + kind.label() + " cannot be added here." + actionHint(kind));
        }
        Map<String, Object> changes = changes(kind, fields);
        if (kind.parentField() != null) {
            if (parentId == null) {
                throw new McpToolException("Give parent: the " + Objects.requireNonNull(kind.parent()).label() + "'s code or id.");
            }
            changes.put(kind.parentField(), parentId);
        }
        Object request = support.valid(support.merge().merge(Map.of(), Objects.requireNonNull(kind.requestType()), changes));
        Object added = Objects.requireNonNull(kind.add()).apply(parentId, request);
        JsonNode node = support.merge().tree(added);
        Long id = kind.key() == McpCatalogKind.Key.ID ? node.path("id").asLong(0) : Objects.requireNonNullElse(parentId, 0L);
        support.recordChange(tool, kind.store(), id, code(node), "added", null, batchId);
        return added;
    }

    /** Changes only the fields sent, through the app's service, and records what changed. */
    public McpSupport.Edit update(String tool, McpCatalogKind kind, Long id, JsonNode fields) {
        if (!kind.canUpdate()) {
            throw new McpToolException("A " + kind.label() + " cannot be changed here." + actionHint(kind));
        }
        Map<String, Object> changes = changes(kind, fields);
        if (changes.isEmpty()) {
            throw new McpToolException("Give at least one field to change in fields.");
        }
        Object current = upsertable(kind) ? find(kind, id) : get(kind, id);
        Object before = current == null ? Map.of() : base(kind, current);
        Class<?> type = Objects.requireNonNull(kind.requestType());
        Object request = support.valid(support.merge().merge(before, type, changes));
        Object after = Objects.requireNonNull(kind.update()).apply(id, request);
        // Both sides in the request's shape, so ids and counts the app adds are not taken for changes.
        McpRecordMerge.Diff diff = support.merge().diff(support.merge().merge(before, type, Map.of()), requestShape(kind, after),
                McpRecordMerge.fields(type));
        if (!diff.isEmpty()) {
            // NFR-73-04: reflection text is never kept in the change store, so a reflection edit is not undone.
            support.recordChange(tool, kind.store(), id, code(support.merge().tree(after), kind, id),
                    kind.reflection() ? "edited" : "updated", kind.reflection() ? null : diff, null);
        }
        return new McpSupport.Edit(after, diff);
    }

    /** Puts back the fields an undone change set (ConnectorUndoService). */
    void revertFields(McpCatalogKind kind, Long id, Map<String, JsonNode> beforeValues) {
        Object current = get(kind, id);
        Object request = support.valid(support.merge().merge(base(kind, current), Objects.requireNonNull(kind.requestType()),
                beforeValues));
        Objects.requireNonNull(kind.update()).apply(id, request);
    }

    /** The current values the undo compares with what the change set. */
    Object base(McpCatalogKind kind, Object record) {
        return kind.editBase() == null ? record : kind.editBase().apply(record);
    }

    /** The record as its save request sees it, so an undo compares like with like. */
    Object requestShape(McpCatalogKind kind, Object record) {
        return support.merge().merge(base(kind, record), Objects.requireNonNull(kind.requestType()), Map.of());
    }

    /** A kind keyed by day, parent or person may be set before it exists. */
    static boolean upsertable(McpCatalogKind kind) {
        return kind.key() != McpCatalogKind.Key.ID;
    }

    private Map<String, Object> changes(McpCatalogKind kind, JsonNode fields) {
        if (fields != null && !fields.isMissingNode() && !fields.isNull() && !fields.isObject()) {
            throw new McpToolException("fields must be an object of field names and values.");
        }
        Map<String, String> allowed = settable(kind);
        Map<String, Object> changes = new LinkedHashMap<>();
        List<String> refused = new ArrayList<>();
        if (fields instanceof ObjectNode object) {
            object.properties().forEach(entry -> {
                String snake = McpSupport.snake(entry.getKey());
                if (allowed.containsKey(snake)) {
                    changes.put(McpRecordTools.camel(snake), entry.getValue());
                } else {
                    refused.add(entry.getKey());
                }
            });
        }
        if (!refused.isEmpty()) {
            throw new McpToolException("A " + kind.label() + " has no field Claude may set named " + String.join(", ", refused)
                    + ". Fields: " + String.join(", ", allowed.keySet()) + ".");
        }
        return changes;
    }

    private static String actionHint(McpCatalogKind kind) {
        return kind.actions().isEmpty() ? "" : " Actions: " + String.join(", ", kind.actions().keySet()) + " (run_action).";
    }

    @Nullable
    static String code(JsonNode node) {
        String code = node.path("code").asString(null);
        return code == null ? node.path("referenceCode").asString(null) : code;
    }

    @Nullable
    static String code(JsonNode node, McpCatalogKind kind, Long id) {
        String code = code(node);
        return code == null && kind.key() == McpCatalogKind.Key.DATE ? LocalDate.ofEpochDay(id).toString() : code;
    }
}
