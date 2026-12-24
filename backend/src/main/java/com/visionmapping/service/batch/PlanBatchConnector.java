package com.visionmapping.service.batch;

import com.visionmapping.dto.response.PlanBatchResponses.PlanBatchView;
import com.visionmapping.dto.response.PlanBatchResponses.BatchRow;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.repository.PlanBatchRepository;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import com.visionmapping.service.connector.mcp.McpBatches;
import com.visionmapping.service.connector.mcp.McpToolException;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * V90 (FR-90-29 to FR-90-32): batches for Claude's connector. The person
 * approves the call in Claude, so the batch starts at once. A batch belongs to
 * the connection that made it (NFR-90-04).
 */
@Component
@RequiredArgsConstructor
public class PlanBatchConnector implements McpBatches {

    /** How long apply_plan_changes waits for its batch, under the time a client waits for an answer. */
    static final Duration APPLY_WAIT = Duration.ofSeconds(45);
    private static final String BATCH_ID = "batch_id";

    private final PlanBatchPlanner planner;
    private final PlanBatchService service;
    private final PlanBatchWorker worker;
    private final PlanBatchRepository batches;
    private final McpBatchOps ops;

    @Override
    public Map<String, Object> start(List<McpBatchOps.Row> rows, @Nullable String requestId) {
        if (rows.size() > PlanBatchService.MAX_ROWS) {
            throw new McpToolException("At most " + PlanBatchService.MAX_ROWS + " changes in one batch. Start the first "
                    + PlanBatchService.MAX_ROWS + " now and the rest as a second batch.");
        }
        Long userId = ops.callerId();
        if (requestId != null) {
            PlanBatch before = batches.findByUserIdAndRequestId(userId, requestId).orElse(null);
            if (before != null) {
                return get(before.getBatchKey());
            }
        }
        List<PlanBatchPlanner.Planned> planned = planner.plan(rows, this::check);
        Map<String, Object> answer = new LinkedHashMap<>();
        List<Map<String, Object>> refused = planned.stream().filter(PlanBatchPlanner.Planned::refused).map(PlanBatchConnector::refused).toList();
        boolean any = planned.stream().anyMatch(row -> !row.refused() && row.code() == null && row.id() == null);
        if (!any) {
            answer.put("started", false);
            answer.put("refused", refused);
            answer.put("already_there", planned.size() - refused.size());
            answer.put("next", "Nothing to save. Fix the refused rows, ask the user, and start a new batch.");
            return answer;
        }
        PlanBatch batch = service.keep(userId, origin(null, requestId), planned);
        PlanBatchView started = service.approve(batch.getBatchKey(), List.of(), null);
        answer.put("started", true);
        answer.put(BATCH_ID, batch.getBatchKey());
        answer.put("title", batch.getTitle());
        answer.put("count", planned.size());
        answer.put("saving", started.counts().open());
        answer.put("already_there", started.counts().skipped());
        answer.put("refused", refused);
        answer.put("next", "It runs in the background. Call get_plan_batch with this batch_id every few seconds until state is DONE, "
                + "PARTLY_DONE or CANCELLED, then tell the user what was saved and what was not.");
        return answer;
    }

    private static Map<String, Object> refused(PlanBatchPlanner.Planned row) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("row", row.index() + 1);
        item.put("kind", PlanBatchPlanner.label(row.shape().kind()));
        item.put("title", row.shown().title());
        item.put("failure", row.failureKind() == null ? null : row.failureKind().name());
        item.put("reason", row.message());
        return item;
    }

    private PlanBatchService.Origin origin(@Nullable String key, @Nullable String requestId) {
        return new PlanBatchService.Origin(PlanBatch.Source.CONNECTOR, key, ops.callerGrant(), requestId, null, null, "en", null);
    }

    private PlanBatchErrors.@Nullable Failure check(McpBatchOps.Row row) {
        Predicate<String> scopes = SecurityContextHolder.getContext().getAuthentication() instanceof ConnectorAuthentication caller
                ? caller::hasScope : scope -> true;
        return ops.allowed(row, scopes) ? null : new PlanBatchErrors.Failure(FailureKind.NOT_ALLOWED,
                "This connection may not do that. The user can connect again in Account → Connected apps and tick the box for it.");
    }

    @Override
    public Map<String, Object> applyPreview(String previewKey, List<PreviewRow> rows) {
        List<PlanBatchPlanner.Planned> planned = planner.plan(rows.stream().map(PreviewRow::row).toList(), this::check).stream()
                .map(row -> withBase(row, rows.get(row.index()).base())).toList();
        List<String> problems = planned.stream().filter(PlanBatchPlanner.Planned::refused).map(PlanBatchConnector::line).toList();
        boolean ready = planned.stream().anyMatch(row -> !row.refused() && row.id() == null);
        if (!ready && !problems.isEmpty()) {
            throw new McpToolException("Nothing was saved. " + String.join(" ", problems) + " Make a new preview and show it to the user again.");
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        if (!ready) {
            answer.put("saved", 0);
            answer.put("already_there", planned.size());
            return answer;
        }
        PlanBatch batch = service.keep(ops.callerId(), origin(previewKey, null), planned);
        service.approve(batch.getBatchKey(), List.of(), null);
        worker.drain(batch.getId(), APPLY_WAIT);
        PlanBatchView now = service.get(batch.getBatchKey());
        List<BatchRow> failed = now.rows().stream().filter(PlanBatchConnector::notSaved).toList();
        if (now.counts().done() == 0 && now.counts().open() == 0) {
            throw new McpToolException("Nothing was saved. " + failed.stream().map(PlanBatchConnector::line).collect(Collectors.joining(" "))
                    + " Make a new preview and show it to the user again.");
        }
        answer.put("saved", now.counts().done());
        answer.put("batch", batch.getBatchKey());
        answer.put("already_there", planned.stream().filter(row -> row.id() != null).count());
        answer.put("added", now.rows().stream().filter(row -> "DONE".equals(row.state()) && "ADD".equals(row.action())).map(this::item).toList());
        answer.put("not_saved", failed.stream().map(this::item).toList());
        answer.put("warnings", ops.dateWarnings(now.rows().stream().map(PlanBatchConnector::code).filter(Objects::nonNull)
                .collect(Collectors.toSet())));
        if (now.counts().open() > 0) {
            answer.put("still_saving", now.counts().open());
            answer.put("next", "The rest is still being saved. Call get_plan_batch with batch_id " + batch.getBatchKey() + ".");
        }
        undoHint(batch).ifPresent(hint -> answer.put("undo", hint));
        answer.put("open_in_vms", ops.link("/vision-map/timeline"));
        return answer;
    }

    private static PlanBatchPlanner.Planned withBase(PlanBatchPlanner.Planned row, McpBatchOps.@Nullable Base base) {
        return base == null || row.bases().isEmpty() ? row : new PlanBatchPlanner.Planned(row.index(), row.rowNo(), row.row(), row.shape(),
                row.needs(), row.lane(), row.shown(), List.of(base), row.state(), row.failureKind(), row.message(), row.code(), row.id(), row.path());
    }

    private static boolean notSaved(BatchRow row) {
        return List.of("FAILED", "UNTICKED", "CANCELLED").contains(row.state()) || "SKIPPED".equals(row.state()) && row.failureKind() != null;
    }

    private static String line(PlanBatchPlanner.Planned row) {
        return words(row.shown().target(), row.shape().kind(), row.shown().title()) + ": " + row.message();
    }

    private static String line(BatchRow row) {
        return words(row.target(), row.kind(), row.title()) + ": " + row.message();
    }

    private static String words(@Nullable String target, String kind, @Nullable String title) {
        return target != null ? target : "New " + PlanBatchPlanner.label(kind) + " \"" + title + "\"";
    }

    @Nullable
    private static String code(BatchRow row) {
        return row.code() != null ? row.code() : row.target();
    }

    private java.util.Optional<String> undoHint(PlanBatch batch) {
        return service.firstChange(batch).map(ops::undoHint);
    }

    @Override
    public Map<String, Object> get(String batchId) {
        PlanBatch batch = mine(batchId);
        PlanBatchView now = service.get(batchId);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(BATCH_ID, batchId);
        answer.put("title", now.title());
        answer.put("state", now.state());
        answer.put("done", now.counts().done());
        answer.put("waiting", now.counts().open());
        answer.put("skipped", now.counts().skipped());
        answer.put("failed", now.counts().failed());
        answer.put("refused", now.counts().unticked());
        answer.put("cancelled", now.counts().cancelled());
        answer.put("items", now.rows().stream().map(this::item).toList());
        boolean active = batch.getState().active();
        if (active) {
            answer.put("next", "Still saving. Ask again in a few seconds.");
        } else {
            answer.put("next", now.canRetry() ? "Ended. Tell the user what was not saved and why. If they agree, call retry_plan_batch."
                    : "Ended. Tell the user what was saved and what was not.");
            undoHint(batch).ifPresent(hint -> answer.put("undo", hint));
        }
        return answer;
    }

    private Map<String, Object> item(BatchRow row) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("row", row.row());
        item.put("kind", PlanBatchPlanner.label(row.kind()));
        item.put("title", row.title());
        item.put("state", row.state());
        if (code(row) != null) {
            item.put("code", code(row));
        }
        if (row.path() != null) {
            item.put("link", ops.link(row.path()));
        }
        if (row.failureKind() != null) {
            item.put("failure", row.failureKind());
            item.put("reason", row.message());
        }
        if ("RETRYING".equals(row.state())) {
            item.put("tries", row.tries());
        }
        return item;
    }

    @Override
    public Map<String, Object> retry(String batchId) {
        mine(batchId);
        service.retry(batchId);
        return get(batchId);
    }

    @Override
    public Map<String, Object> cancel(String batchId) {
        mine(batchId);
        service.cancel(batchId);
        return get(batchId);
    }

    /** A batch id from another connection, or of the assistant, is answered as if it did not exist. */
    private PlanBatch mine(String batchId) {
        return batches.findByBatchKeyAndUserId(batchId, ops.callerId())
                .filter(batch -> batch.getSource() == PlanBatch.Source.CONNECTOR && Objects.equals(batch.getGrantId(), ops.callerGrant()))
                .orElseThrow(() -> new McpToolException("No batch of this connection has that id.", McpToolException.Reason.NOT_FOUND));
    }
}
