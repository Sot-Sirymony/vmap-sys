package com.visionmapping.service.batch;

import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.repository.PlanBatchItemRepository;
import com.visionmapping.repository.PlanBatchRepository;
import com.visionmapping.service.connector.mcp.McpBatchOps;
import com.visionmapping.service.connector.mcp.McpBatchOps.Base;
import com.visionmapping.service.connector.mcp.McpBatchOps.Row;
import com.visionmapping.service.connector.mcp.McpBatchOps.Saved;
import com.visionmapping.util.Copies;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;

/**
 * V90 (FR-90-13, FR-90-17): saves one claimed item in its own transaction. The
 * item is marked done in the same transaction as the change, so after a stop
 * either both are there or neither, and it is never saved twice (BR-90-3).
 */
@Slf4j
@Component
public class PlanBatchRunner {

    /** Shorter than the lease; a save that takes longer is stopped and tried again. */
    static final int SAVE_SECONDS = 45;
    /** Two items saved at once may take the same new code; the later one tries again at once. */
    static final int COLLISION_TRIES = 6;
    static final String CHANGED = "Changed since you approved.";

    private final PlanBatchRepository batches;
    private final PlanBatchItemRepository items;
    private final ConnectorChangeRepository changes;
    private final PlanBatchQueue queue;
    private final PlanBatchPerson person;
    private final McpBatchOps ops;
    private final EntityManager entityManager;
    private final Clock clock;
    private final TransactionTemplate save;

    @SuppressWarnings("java:S107")
    public PlanBatchRunner(PlanBatchRepository batches, PlanBatchItemRepository items, ConnectorChangeRepository changes,
                           PlanBatchQueue queue, PlanBatchPerson person, McpBatchOps ops, EntityManager entityManager, Clock clock,
                           PlatformTransactionManager transactionManager) {
        this.batches = batches;
        this.items = items;
        this.changes = changes;
        this.queue = queue;
        this.person = person;
        this.ops = ops;
        this.entityManager = entityManager;
        this.clock = clock;
        this.save = new TransactionTemplate(transactionManager);
        this.save.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.save.setTimeout(SAVE_SECONDS);
    }

    /** The values at approval, as stored with an item. */
    record Bases(List<Base> bases) {
        Bases {
            bases = Copies.list(bases);
        }
    }

    public void run(PlanBatchQueue.Claim claim) {
        for (int attempt = 1; ; attempt++) {
            try {
                save.executeWithoutResult(status -> items.lockClaimed(claim.itemId(), claim.token()).ifPresent(this::saveItem));
                return;
            } catch (RuntimeException error) {
                boolean collision = PlanBatchErrors.collision(error);
                if (collision && attempt < COLLISION_TRIES) {
                    continue;
                }
                PlanBatchErrors.Failure failure = collision
                        ? new PlanBatchErrors.Failure(FailureKind.TEMPORARY, PlanBatchErrors.TEMPORARY_TEXT) : PlanBatchErrors.of(error);
                note(claim, error, failure);
                queue.failed(claim, failure);
                return;
            }
        }
    }

    /** FR-90-36: the batch and the item, never the person's words. */
    private static void note(PlanBatchQueue.Claim claim, RuntimeException error, PlanBatchErrors.Failure failure) {
        if (!PlanBatchErrors.refusal(error) && failure.kind() != FailureKind.TEMPORARY) {
            log.error("Batch {} item {} failed", claim.batchId(), claim.itemId(), error);
        } else {
            log.info("Batch {} item {} was not saved: {} ({})", claim.batchId(), claim.itemId(), failure.kind(),
                    error.getClass().getSimpleName());
        }
    }

    private void saveItem(PlanBatchItem item) {
        PlanBatch batch = batches.findById(item.getBatchId()).orElseThrow();
        List<PlanBatchItem> all = items.findByBatchIdOrderByRowNo(batch.getId());
        Map<String, PlanBatchItem> byRef = all.stream().filter(each -> each.getRef() != null && item.needs().contains(each.getRowNo()))
                .collect(Collectors.toMap(PlanBatchItem::getRef, each -> each, (first, second) -> first));
        Set<String> own = all.stream().filter(each -> each.getState() == State.DONE && "ADD".equals(each.getAction()))
                .map(PlanBatchItem::getResultCode).filter(Objects::nonNull).collect(Collectors.toSet());
        JsonNode input = McpBatchOps.replace(person.read(item.getInput()), ref -> result(byRef.get(ref), ref));
        Row row = new Row(item.getRef(), item.getTool(), input);
        Saved saved = person.run(batch, row, () -> {
            Saved earlier = ops.earlier(row, changes.findByUserIdAndRequestIdOrderByIdAsc(batch.getUserId(), item.getRequestId()));
            if (earlier != null) {
                return earlier;
            }
            if (item.getBase() != null && !ops.changedSince(person.read(item.getBase(), Bases.class).bases()).isEmpty()) {
                return null;
            }
            Saved now = ops.save(row, own::contains, batch.getBatchKey(), item.getRequestId());
            // A broken database rule shows here, while the item can still be answered with its reason.
            entityManager.flush();
            return now;
        });
        finish(item, saved);
    }

    private static String result(@Nullable PlanBatchItem parent, String ref) {
        return parent == null || parent.getResultId() == null ? "new:" + ref
                : Objects.requireNonNullElse(parent.getResultCode(), String.valueOf(parent.getResultId()));
    }

    private void finish(PlanBatchItem item, @Nullable Saved saved) {
        item.setClaimToken(null);
        item.setLeaseUntil(null);
        item.setFinishedAt(clock.instant());
        if (saved == null) {
            item.setState(State.FAILED);
            item.setFailureKind(FailureKind.CHANGED);
            item.setMessage(CHANGED);
            return;
        }
        item.setState(saved.matched() ? State.SKIPPED : State.DONE);
        item.setFailureKind(null);
        item.setMessage(null);
        item.setResultCode(saved.code());
        item.setResultId(saved.id());
        item.setResultPath(saved.path());
        item.setChangeId(saved.changeId());
    }
}
