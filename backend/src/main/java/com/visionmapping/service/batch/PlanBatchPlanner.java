package com.visionmapping.service.batch;

import com.visionmapping.dto.response.AssistantResponses.Field;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import com.visionmapping.service.connector.mcp.McpBatchOps.Action;
import com.visionmapping.service.connector.mcp.McpBatchOps.Base;
import com.visionmapping.service.connector.mcp.McpBatchOps.Row;
import com.visionmapping.service.connector.mcp.McpBatchOps.Saved;
import com.visionmapping.service.connector.mcp.McpBatchOps.Shape;
import com.visionmapping.util.Copies;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V90 (FR-90-03, FR-90-15): puts the rows of a batch in order, parents before
 * children, and tries them all in one transaction that is always rolled back.
 * Each row comes out ready, skipped (already in the plan) or refused with the
 * reason. Nothing is saved here.
 */
@Slf4j
@Component
public class PlanBatchPlanner {

    private final McpBatchOps ops;
    private final TransactionTemplate dryRun;

    public PlanBatchPlanner(McpBatchOps ops, PlatformTransactionManager transactionManager) {
        this.ops = ops;
        this.dryRun = new TransactionTemplate(transactionManager);
        this.dryRun.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    /** What the table shows of a row, stored with it. */
    public record Shown(@Nullable String title, @Nullable String parent, @Nullable Integer parentRow, @Nullable String target,
                        List<Field> fields, @Nullable String note) {
        public Shown {
            fields = Copies.list(fields);
        }
    }

    /** One row, tried. index is its place in the list the caller gave; rowNo its place in the table. */
    public record Planned(int index, int rowNo, Row row, Shape shape, List<Integer> needs, String lane, Shown shown,
                          List<Base> bases, State state, @Nullable FailureKind failureKind, @Nullable String message,
                          @Nullable String code, @Nullable Long id, @Nullable String path) {
        public Planned {
            needs = Copies.list(needs);
            bases = Copies.list(bases);
        }

        public boolean refused() {
            return state == State.UNTICKED;
        }
    }

    /** One row while it is worked on. */
    private static final class Draft {
        private final int index;
        private final Row row;
        private final Shape shape;
        private int rowNo;
        private final Set<Draft> needs = new LinkedHashSet<>();
        private String lane = "";
        private PlanBatchErrors.@Nullable Failure refusal;
        private boolean fixed;
        @Nullable private Saved saved;
        private List<Base> bases = List.of();
        @Nullable private String existingTitle;
        @Nullable private String parentText;

        Draft(int index, Row row, Shape shape) {
            this.index = index;
            this.row = row;
            this.shape = shape;
        }

        void refuse(FailureKind kind, String message) {
            refusal = new PlanBatchErrors.Failure(kind, message);
        }
    }

    /** Stops a try at a row that failed in a way no rule explains, so the rest can be tried without it. */
    private static final class Unexpected extends RuntimeException {
        private static final long serialVersionUID = 1L;
        private final transient Draft draft;

        Unexpected(Draft draft, RuntimeException cause) {
            super(cause);
            this.draft = draft;
        }
    }

    /**
     * Tries the rows as the signed-in person. check gives the reason a row may
     * not run now (a box that is off, a page rule), or null.
     */
    public List<Planned> plan(List<Row> rows, Function<Row, PlanBatchErrors.@Nullable Failure> check) {
        List<Draft> drafts = new ArrayList<>();
        for (int index = 0; index < rows.size(); index++) {
            drafts.add(new Draft(index, rows.get(index), ops.shape(rows.get(index))));
        }
        List<Draft> ordered = ordered(drafts);
        for (Draft draft : ordered) {
            if (draft.refusal == null) {
                draft.refusal = checked(draft.row, check);
            }
            draft.fixed = draft.refusal != null;
        }
        // A row that fails unexpectedly spoils the transaction, so it is left out and the rest tried again.
        for (int attempt = 0; attempt <= ordered.size(); attempt++) {
            try {
                dryRun.executeWithoutResult(status -> {
                    status.setRollbackOnly();
                    tryAll(ordered);
                });
                break;
            } catch (Unexpected failed) {
                RuntimeException cause = (RuntimeException) failed.getCause();
                if (PlanBatchErrors.temporary(cause)) {
                    throw cause;
                }
                log.warn("A batch row of {} failed its dry run: {}", failed.draft.row.tool(), cause.getClass().getSimpleName());
                failed.draft.refusal = PlanBatchErrors.of(cause);
                failed.draft.fixed = true;
            } finally {
                ops.forget();
            }
        }
        return ordered.stream().map(PlanBatchPlanner::planned).toList();
    }

    private static PlanBatchErrors.@Nullable Failure checked(Row row, Function<Row, PlanBatchErrors.@Nullable Failure> check) {
        try {
            return check.apply(row);
        } catch (RuntimeException refused) {
            if (!PlanBatchErrors.refusal(refused)) {
                throw refused;
            }
            return PlanBatchErrors.of(refused);
        }
    }

    /** Finds each row's new parents; a ref nobody has, or one given twice, refuses the row. */
    private static void link(List<Draft> drafts) {
        Map<String, Draft> byRef = new HashMap<>();
        for (Draft draft : drafts) {
            if (draft.row.ref() != null && byRef.putIfAbsent(draft.row.ref(), draft) != null) {
                draft.refuse(FailureKind.FIX_INPUT, "Two rows have ref \"" + draft.row.ref() + "\". Give each new item its own ref.");
            }
        }
        for (Draft draft : drafts) {
            for (String ref : McpBatchOps.refs(draft.row.input())) {
                Draft needed = byRef.get(ref);
                if (needed == null || needed == draft) {
                    draft.refuse(FailureKind.NOT_FOUND, "No row of this batch has the ref \"" + ref + "\".");
                } else {
                    draft.needs.add(needed);
                }
            }
        }
    }

    /** Table order, with each row after the rows it needs. */
    private static List<Draft> ordered(List<Draft> drafts) {
        link(drafts);
        List<Draft> ordered = new ArrayList<>();
        Set<Draft> placed = new HashSet<>();
        for (Draft draft : drafts) {
            place(draft, placed, new LinkedHashSet<>(), ordered);
        }
        for (int at = 0; at < ordered.size(); at++) {
            ordered.get(at).rowNo = at + 1;
        }
        return ordered;
    }

    private static void place(Draft draft, Set<Draft> placed, Set<Draft> path, List<Draft> ordered) {
        if (placed.contains(draft)) {
            return;
        }
        path.add(draft);
        for (Draft needed : List.copyOf(draft.needs)) {
            if (path.contains(needed)) {
                draft.refuse(FailureKind.FIX_INPUT, "These rows need each other, so none can be first.");
                draft.needs.remove(needed);
            } else {
                place(needed, placed, path, ordered);
            }
        }
        path.remove(draft);
        placed.add(draft);
        ordered.add(draft);
    }

    private void tryAll(List<Draft> ordered) {
        Set<String> own = new HashSet<>();
        Set<String> touched = new HashSet<>();
        for (Draft draft : ordered) {
            if (!draft.fixed) {
                draft.refusal = null;
            }
            draft.saved = null;
            describe(draft);
            draft.lane = lane(draft);
            if (draft.refusal != null) {
                continue;
            }
            Draft missing = draft.needs.stream().filter(needed -> needed.refusal != null).findFirst().orElse(null);
            if (missing != null) {
                draft.refuse(FailureKind.NOT_FOUND, "Its " + label(missing.shape.kind()) + " cannot be added.");
                continue;
            }
            if ("run_action".equals(draft.row.tool())) {
                // An action may do more than change the plan, so it is not tried before the person approves.
                continue;
            }
            try {
                draft.saved = ops.save(new Row(draft.row.ref(), draft.row.tool(), resolved(draft)), own::contains, null, null);
                remember(draft, own, touched);
            } catch (RuntimeException failed) {
                if (!PlanBatchErrors.refusal(failed)) {
                    throw new Unexpected(draft, failed);
                }
                draft.refusal = PlanBatchErrors.of(failed);
            }
        }
    }

    private static void remember(Draft draft, Set<String> own, Set<String> touched) {
        Saved saved = Objects.requireNonNull(draft.saved);
        if (draft.shape.action() == Action.ADD && !saved.matched() && saved.code() != null) {
            own.add(saved.code());
        }
        // The values at approval hold only for a record that is there already and that no earlier row changes too.
        touched.addAll(saved.added());
        draft.bases = saved.bases().stream().filter(base -> touched.add(base.kind() + ":" + base.id())).toList();
    }

    private static tools.jackson.databind.JsonNode resolved(Draft draft) {
        return McpBatchOps.replace(draft.row.input(), ref -> {
            Saved parent = draft.needs.stream().filter(needed -> ref.equals(needed.row.ref())).findFirst()
                    .map(needed -> needed.saved).orElse(null);
            return parent == null ? "new:" + ref : Objects.requireNonNullElse(parent.code(), String.valueOf(parent.id()));
        });
    }

    /** The titles of the item and of the parent already in the plan, for the table. */
    private void describe(Draft draft) {
        if (draft.existingTitle == null && draft.shape.target() != null && !draft.shape.target().isBlank()) {
            draft.existingTitle = ops.titleOf(draft.shape.kind(), draft.shape.target());
        }
        String parent = draft.shape.parent();
        if (draft.parentText == null && parent != null && McpBatchOps.refs(node(parent)).isEmpty()) {
            String title = ops.titleOf("", parent);
            draft.parentText = title == null ? parent : parent + " " + title;
        }
    }

    private static tools.jackson.databind.JsonNode node(String text) {
        return tools.jackson.databind.node.JsonNodeFactory.instance.stringNode(text);
    }

    /** FR-90-15: rows of one lane run one after another: one lane for a dream and all under it. */
    private String lane(Draft draft) {
        String named = draft.shape.parent() != null ? draft.shape.parent() : draft.shape.target();
        if (named != null) {
            for (String ref : McpBatchOps.refs(node(named))) {
                Draft parent = draft.needs.stream().filter(needed -> ref.equals(needed.row.ref())).findFirst().orElse(null);
                if (parent != null) {
                    boolean adds = parent.shape.action() == Action.ADD;
                    return adds && "DREAM".equals(parent.shape.kind()) ? "new:" + parent.rowNo
                            : adds && "AREA".equals(parent.shape.kind()) ? "area:" + parent.rowNo : parent.lane;
                }
            }
            String dream = ops.dreamOf(named);
            if (dream != null) {
                return dream;
            }
            if ("DREAM".equals(draft.shape.kind())) {
                return "area:" + named.toUpperCase(Locale.ROOT);
            }
        }
        return draft.shape.kind();
    }

    static String label(String kind) {
        return "AREA".equals(kind) ? "vision area" : "PROGRESS".equals(kind) ? "progress note"
                : kind.isBlank() ? "item" : kind.toLowerCase(Locale.ROOT).replace('_', ' ');
    }

    private static Planned planned(Draft draft) {
        Saved saved = draft.saved;
        boolean add = draft.shape.action() == Action.ADD;
        List<Field> fields = (add || saved == null ? McpBatchOps.given(draft.row, draft.shape) : saved.values()).stream()
                .map(value -> new Field(value.name(), value.before(), value.after())).toList();
        String title = draft.shape.title() != null ? draft.shape.title() : draft.existingTitle;
        Integer parentRow = draft.needs.isEmpty() ? null : draft.needs.iterator().next().rowNo;
        Shown shown = new Shown(title, draft.parentText, parentRow, draft.shape.target(), fields, saved == null ? null : saved.note());
        List<Integer> needs = draft.needs.stream().map(needed -> needed.rowNo).toList();
        boolean matched = saved != null && saved.matched();
        State state = draft.refusal != null ? State.UNTICKED : matched ? State.SKIPPED : State.READY;
        return new Planned(draft.index, draft.rowNo, draft.row, draft.shape, needs, draft.lane, shown, draft.bases, state,
                draft.refusal == null ? null : draft.refusal.kind(), draft.refusal == null ? null : draft.refusal.message(),
                matched ? saved.code() : null, matched ? saved.id() : null, matched ? saved.path() : null);
    }
}
