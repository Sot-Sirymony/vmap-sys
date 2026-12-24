package com.visionmapping.service.ai.assistant;

import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.service.batch.PlanBatchErrors;
import com.visionmapping.service.batch.PlanBatchPlanner.Planned;
import com.visionmapping.service.batch.PlanBatchService;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import com.visionmapping.service.connector.mcp.McpBatchOps.Row;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.ObjectMapper;

/**
 * V90 (FR-90-01 to FR-90-04): every change Claude asks for in one message,
 * gathered into one table. After each step the whole table is tried again, so
 * each call is answered with what would happen to its rows, and a row Claude
 * corrects takes the place of the one that was refused.
 */
final class AssistantChanges {

    static final String IN_TABLE = "In the table the person will approve. Nothing is saved yet. Go on with the rest of what they "
            + "asked, or end your message.";
    static final String ALREADY = "This is already in the table. Do not send it again; end your message when nothing is missing.";
    static final String FULL = "At most " + PlanBatchService.MAX_ROWS + " changes fit in one table, and it is full. Tell the person you "
            + "can plan the rest once this table is saved.";
    static final String TOO_MANY = "At most 200 changes at once. I can do the first 200 now.";

    private final McpBatchOps ops;
    private final ObjectMapper objectMapper;
    private final Function<List<Row>, List<Planned>> dryRun;
    private final List<Entry> entries = new ArrayList<>();
    private final Set<String> seen = new HashSet<>();
    private List<Planned> planned = List.of();
    private boolean overflow;
    private boolean fresh;

    /** One row, the call it came in, and where it stands. */
    private static final class Entry {
        private final AssistantToolLoop.Call call;
        private final Row row;
        @Nullable private Planned planned;

        Entry(AssistantToolLoop.Call call, Row row) {
            this.call = call;
            this.row = row;
        }
    }

    /** One call to answer once the table was tried. */
    record Asked(String useId, AssistantToolLoop.Call call, @Nullable String answer, boolean error) {
    }

    AssistantChanges(McpBatchOps ops, ObjectMapper objectMapper, Function<List<Row>, List<Planned>> dryRun) {
        this.ops = ops;
        this.objectMapper = objectMapper;
        this.dryRun = dryRun;
    }

    /** Takes one call into the table. */
    Asked add(String useId, AssistantToolLoop.Call call) {
        if (!seen.add(call.tool + objectMapper.writeValueAsString(call.input))) {
            call.status = null;
            return new Asked(useId, call, ALREADY, false);
        }
        fresh = true;
        List<Row> rows;
        try {
            rows = ops.expand(call.tool, objectMapper.valueToTree(call.input), null);
        } catch (RuntimeException refused) {
            if (!PlanBatchErrors.refusal(refused)) {
                throw refused;
            }
            return new Asked(useId, call, "Refused: " + refused.getMessage(), true);
        }
        int space = PlanBatchService.MAX_ROWS;
        for (Row row : rows) {
            entries.removeIf(entry -> corrects(row, entry));
            if (entries.size() >= space) {
                overflow = true;
                break;
            }
            entries.add(new Entry(call, row));
        }
        return new Asked(useId, call, null, false);
    }

    /** The same new item or the same change again, after it was refused. */
    private boolean corrects(Row row, Entry entry) {
        if (entry.planned == null || !entry.planned.refused()) {
            return false;
        }
        if (row.ref() != null && row.ref().equals(entry.row.ref())) {
            return true;
        }
        McpBatchOps.Shape now = ops.shape(row);
        McpBatchOps.Shape before = entry.planned.shape();
        if (now.action() != before.action() || !now.kind().equals(before.kind())) {
            return false;
        }
        return now.title() != null && now.title().equalsIgnoreCase(before.title())
                || now.target() != null && now.target().equalsIgnoreCase(before.target());
    }

    /** Whether something new was asked since the last look. */
    boolean takeFresh() {
        boolean was = fresh;
        fresh = false;
        return was;
    }

    void tryAll() {
        if (entries.isEmpty()) {
            planned = List.of();
            return;
        }
        planned = dryRun.apply(entries.stream().map(entry -> entry.row).toList());
        planned.forEach(row -> entries.get(row.index()).planned = row);
    }

    /** What Claude is told about one call: each row that needs attention, and how many are ready. */
    String answer(Asked asked) {
        if (asked.answer() != null) {
            return asked.answer();
        }
        List<Planned> mine = entries.stream().filter(entry -> entry.call == asked.call()).map(entry -> entry.planned)
                .filter(Objects::nonNull).toList();
        StringBuilder text = new StringBuilder();
        long ready = mine.stream().filter(row -> !row.refused() && row.id() == null).count();
        if (ready > 0) {
            text.append(ready).append(ready == 1 ? " row ready." : " rows ready.");
        }
        for (Planned row : mine) {
            if (row.refused()) {
                text.append('\n').append(name(row)).append(": refused. ").append(row.message());
            } else if (row.id() != null) {
                text.append('\n').append(name(row)).append(": already in the plan").append(row.code() == null ? "" : " as " + row.code())
                        .append(", so it will be skipped.");
            }
        }
        if (mine.stream().anyMatch(Planned::refused)) {
            text.append("\nYou may send a corrected version of a refused row with the same ref or title; it takes its place. "
                    + "If something is not allowed, tell the person which box to tick instead.");
        }
        if (mine.isEmpty() || overflow && mine.size() < entries.size()) {
            text.append('\n').append(overflow ? FULL : "");
        }
        return (text + "\n" + IN_TABLE).trim();
    }

    boolean refused(Asked asked) {
        List<Planned> mine = entries.stream().filter(entry -> entry.call == asked.call()).map(entry -> entry.planned)
                .filter(Objects::nonNull).toList();
        return asked.error() || !mine.isEmpty() && mine.stream().allMatch(Planned::refused);
    }

    private static String name(Planned row) {
        String title = row.shown().title();
        return "Row " + (row.index() + 1) + " (" + row.shape().action().name().toLowerCase(java.util.Locale.ROOT) + " "
                + row.shape().kind().toLowerCase(java.util.Locale.ROOT) + (title == null ? "" : " \"" + title + "\"") + ")";
    }

    List<Planned> planned() {
        return planned;
    }

    boolean overflow() {
        return overflow;
    }

    boolean isEmpty() {
        return entries.isEmpty();
    }

    /** The one change of the message, when it came as a call of its own and not in a preview; else null. */
    AssistantToolLoop.@Nullable Call single() {
        return entries.size() == 1 && !McpBatchOps.PLAN_ROW.equals(entries.get(0).row.tool()) ? entries.get(0).call : null;
    }

    Set<AssistantToolLoop.Call> calls() {
        Set<AssistantToolLoop.Call> calls = new java.util.LinkedHashSet<>();
        entries.forEach(entry -> calls.add(entry.call));
        return calls;
    }

    boolean anyNotAllowed() {
        return planned.stream().anyMatch(row -> row.failureKind() == FailureKind.NOT_ALLOWED);
    }

    static Map<String, Object> summary(List<Planned> rows) {
        return Map.of("rows", rows.size(), "ready", rows.stream().filter(row -> !row.refused() && row.id() == null).count(),
                "refused", rows.stream().filter(Planned::refused).count());
    }
}
