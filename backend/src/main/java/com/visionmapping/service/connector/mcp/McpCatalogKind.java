package com.visionmapping.service.connector.mcp;

import com.visionmapping.util.Copies;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.BiFunction;
import java.util.function.Function;
import java.util.function.LongConsumer;
import lombok.Builder;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.JsonNode;

/**
 * V73 (FR-73-01): one kind of record in the connector's catalogue, with the
 * app services that read and change it. The kind-based tools
 * ({@link McpCatalogTools}) serve every kind the same way, so a new kind needs
 * only a new entry (NFR-73-08).
 *
 * @param name        the word Claude uses, such as {@code milestone}
 * @param store       how {@code connector_changes.record_kind} names it (at most 10 letters)
 * @param label       plain words for the kind
 * @param description when to use it, for {@code describe_kinds}
 * @param reflection  true for private reflections: needs the {@code reflections} scope and AI consent (FR-73-24, 26)
 * @param parent      the kind of the parent Claude names in {@code parent}, if any
 * @param parentField the request field the parent's id goes into on add
 * @param key         what a record's id is
 * @param requestType the request the app's add and update take; null when Claude cannot set fields
 * @param hidden      fields never shown to Claude nor set by it
 * @param list        the records, for a parent when given
 * @param get         one record by id; null to find it in {@code list}
 * @param add         adds one: (parent id, request) → response
 * @param update      changes one: (id, request) → response
 * @param editBase    the current values as the request sees them; null when the response already matches
 * @param archive     the app's archive
 * @param restore     the app's restore
 * @param remove      the app's own removal, used only to undo an add made through Claude (D-73-04)
 * @param actions     the kind's actions for {@code run_action}: they change data
 * @param views       extra read-only views of one record for {@code get_record}, such as a task's activity
 * @param extraScope  V74: a scope needed on top of the usual one, such as {@code criticism}; null for none
 * @param bulk        V74 (FR-74-09): may be added many at a time through preview_plan_changes
 * @param planParent  V151 (FR-151-01): a list may be limited to a dream, goal, step or task, named by its code
 * @param filters     V151 (FR-151-02): the states a list may be limited to
 */
@Builder
@SuppressWarnings("java:S107")
public record McpCatalogKind(String name, String store, String label, String description, boolean reflection,
                             @Nullable McpKind parent, @Nullable String parentField, Key key,
                             @Nullable Class<?> requestType, Set<String> hidden,
                             Function<Query, List<?>> list, @Nullable Function<Long, Object> get,
                             @Nullable BiFunction<Long, Object, Object> add, @Nullable BiFunction<Long, Object, Object> update,
                             @Nullable Function<Object, Object> editBase,
                             @Nullable LongConsumer archive, @Nullable LongConsumer restore, @Nullable LongConsumer remove,
                             Map<String, Action> actions, Map<String, Function<Long, Object>> views,
                             @Nullable String extraScope, boolean bulk, boolean planParent, List<String> filters) {

    /** What a record's id is. */
    public enum Key {
        /** The record's own id. */
        ID,
        /** One record per parent: its id is the parent's id (a task's checklist, a dream's review rhythm). */
        PARENT,
        /** One record per day: its id is the date, YYYY-MM-DD (a Daily Log, an attitude check-in). */
        DATE,
        /** One record for the person: no id. */
        SINGLE
    }

    /**
     * A list request: the parent's id when Claude named one, and whether archived records are wanted.
     * parentRef is the code as given, for a kind whose parent may be any plan item; filter is one of the kind's.
     */
    public record Query(@Nullable Long parentId, boolean includeArchived, @Nullable String parentRef, @Nullable String filter) {

        public Query(@Nullable Long parentId, boolean includeArchived) {
            this(parentId, includeArchived, null, null);
        }
    }

    /**
     * One action that is not a plain edit (FR-73-06). Actions are never undone
     * by {@code undo_change}; {@code undoNote} says so to the person (FR-73-08).
     *
     * @param onRecord true when it needs a record's id; false for an action on the kind
     */
    @SuppressWarnings("java:S107")
    public record Action(String name, String description, Map<String, Object> inputs, List<String> required,
                         boolean onRecord, String undoNote, BiFunction<Long, JsonNode, Object> run) {

        public Action {
            inputs = Copies.map(inputs);
            required = Copies.list(required);
        }
    }

    public McpCatalogKind {
        hidden = Copies.set(hidden);
        actions = Copies.map(actions);
        views = Copies.map(views);
        filters = Copies.list(filters);
        key = key == null ? Key.ID : key;
        if (store != null && store.length() > 10) {
            throw new IllegalArgumentException("A catalogue kind's store name has at most 10 letters: " + store);
        }
    }

    /** Every kind starts with no hidden fields, actions or views; Lombok fills in the rest of the builder. */
    public static class McpCatalogKindBuilder {
        private Set<String> hidden = Set.of();
        private Map<String, Action> actions = Map.of();
        private Map<String, Function<Long, Object>> views = Map.of();
        private List<String> filters = List.of();
    }

    public boolean canAdd() {
        return add != null && requestType != null;
    }

    public boolean canUpdate() {
        return update != null && requestType != null;
    }

    public boolean canArchive() {
        return archive != null && restore != null;
    }
}
