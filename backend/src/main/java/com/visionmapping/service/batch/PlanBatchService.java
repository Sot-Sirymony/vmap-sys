package com.visionmapping.service.batch;

import com.visionmapping.dto.response.PlanBatchResponses.PlanBatchView;
import com.visionmapping.dto.response.PlanBatchResponses.BatchUndone;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.repository.PlanBatchItemRepository;
import com.visionmapping.repository.PlanBatchItemRepository.Count;
import com.visionmapping.repository.PlanBatchRepository;
import com.visionmapping.service.connector.ConnectorSecrets;
import com.visionmapping.service.connector.mcp.ConnectorUndoService;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V90 (FR-90-07 to FR-90-28): the person's batches: keep a planned one until it
 * is approved, then approve, stop, retry and undo it. Every call finds the
 * batch by its id and its person (NFR-90-04).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PlanBatchService {

    public static final int MAX_ROWS = 200;
    /** FR-90-10. */
    static final Duration WAITS = Duration.ofHours(24);
    static final Duration LISTED = Duration.ofDays(30);
    static final String EXPIRED = "This plan expired. Ask again to see it fresh.";

    private final PlanBatchRepository batches;
    private final PlanBatchItemRepository items;
    private final ConnectorChangeRepository changes;
    private final PlanBatchViews views;
    private final PlanBatchPerson json;
    private final PlanBatchWorker worker;
    private final ConnectorUndoService undo;
    private final EntityLookup lookup;
    private final TransactionTemplate transactions;
    private final Clock clock;

    /** Where a batch comes from. key is given only for a saved preview. */
    public record Origin(PlanBatch.Source source, @Nullable String key, @Nullable Long grantId, @Nullable String requestId,
                         @Nullable Long conversationId, @Nullable Long messageId, String language, @Nullable String page) {
    }

    /** Keeps the tried rows as a batch that waits for approval. */
    @Transactional
    public PlanBatch keep(Long userId, Origin origin, List<PlanBatchPlanner.Planned> planned) {
        Instant now = clock.instant();
        String key = origin.key() != null ? origin.key() : "pb_" + ConnectorSecrets.newToken().substring(0, 32);
        List<Count> counts = planned.stream().map(row -> new Count(0L, row.shape().action().name(), row.shape().kind(), row.state(),
                row.failureKind(), 1)).toList();
        PlanBatch batch = batches.save(PlanBatch.builder().batchKey(key).userId(userId).source(origin.source()).grantId(origin.grantId())
                .requestId(origin.requestId()).conversationId(origin.conversationId()).messageId(origin.messageId())
                .title(PlanBatchViews.title(PlanBatchViews.parts(counts))).language("km".equals(origin.language()) ? "km" : "en")
                .page(origin.page()).state(PlanBatch.State.PLANNED).expiresAt(now.plus(WAITS)).build());
        items.saveAll(planned.stream().map(row -> item(batch, row)).toList());
        return batch;
    }

    public PlanBatchView view(PlanBatch batch) {
        return views.full(batch);
    }

    private PlanBatchItem item(PlanBatch batch, PlanBatchPlanner.Planned row) {
        return PlanBatchItem.builder().batchId(batch.getId()).rowNo(row.rowNo()).ref(cut(row.row().ref(), 80))
                .dependsOn(PlanBatchItem.stored(row.needs())).lane(Objects.requireNonNull(cut(row.lane(), 80))).exclusive(row.shape().exclusive())
                .tool(Objects.requireNonNull(cut(row.row().tool(), 40))).kind(row.shape().kind()).action(row.shape().action().name())
                .input(json.write(row.row().input())).shown(json.write(row.shown()))
                .base(row.bases().isEmpty() ? null : json.write(new PlanBatchRunner.Bases(row.bases())))
                .state(row.state()).failureKind(row.failureKind()).message(cut(row.message(), 1000))
                .resultCode(row.code()).resultId(row.id()).resultPath(row.path())
                .requestId(batch.getBatchKey() + ":" + row.rowNo()).build();
    }

    @Nullable
    private static String cut(@Nullable String text, int max) {
        return text == null || text.length() <= max ? text : text.substring(0, max);
    }

    // ------------------------------------------------------------------- the person's own batches

    @Transactional(readOnly = true)
    public List<PlanBatchView> list() {
        return views.list(batches.findByUserIdAndCreatedAtAfterOrderByIdDesc(lookup.userId(), clock.instant().minus(LISTED)));
    }

    @Transactional(readOnly = true)
    public PlanBatchView get(String key) {
        return views.full(owned(key));
    }

    /** V84 (FR-84-07): the batch of each reply in a conversation, so a reload shows its card again. */
    @Transactional(readOnly = true)
    public Map<Long, PlanBatchView> ofConversation(Long conversationId) {
        return batches.findByConversationIdAndMessageIdNotNull(conversationId).stream()
                .collect(Collectors.toMap(PlanBatch::getMessageId, views::full, (first, second) -> second));
    }

    /** The person has the card open: no notification is needed when it ends (FR-90-27). */
    @Transactional
    public PlanBatchView watch(String key) {
        PlanBatch batch = owned(key);
        batches.watched(batch.getId(), clock.instant());
        return views.full(batch);
    }

    /** FR-90-07, FR-90-08, FR-90-11: saves the decision and answers at once. A second press changes nothing. */
    @Transactional
    public PlanBatchView approve(String key, List<Integer> untick, @Nullable String language) {
        PlanBatch batch = locked(key);
        Instant now = clock.instant();
        if (batch.getState() != PlanBatch.State.PLANNED) {
            return views.full(batch);
        }
        if (batch.getExpiresAt().isBefore(now)) {
            batch.setState(PlanBatch.State.EXPIRED);
            batch.setFinishedAt(now);
            batch.setToldAt(now);
            return views.full(batch);
        }
        List<PlanBatchItem> all = items.findByBatchIdOrderByRowNo(batch.getId());
        Set<Integer> out = new HashSet<>(untick);
        long ready = 0;
        for (PlanBatchItem item : all) {
            if (item.getState() != State.READY) {
                continue;
            }
            // Parents come first, so this reaches every new child too.
            if (out.contains(item.getRowNo()) || item.needs().stream().anyMatch(out::contains)) {
                out.add(item.getRowNo());
                item.setState(State.UNTICKED);
            } else {
                item.setState(State.WAITING);
                ready++;
            }
        }
        if (ready == 0) {
            throw new BusinessRuleException("Tick at least one row, or choose Not now.");
        }
        if (language != null) {
            batch.setLanguage(language);
        }
        batch.setState(PlanBatch.State.QUEUED);
        batch.setApprovedAt(now);
        batch.setRuns(1);
        worker.wake();
        return views.full(batch);
    }

    /** FR-90-07 Not now, and FR-90-18: what has not started stops; what is saved stays. */
    @Transactional
    public PlanBatchView cancel(String key) {
        PlanBatch batch = locked(key);
        Instant now = clock.instant();
        if (batch.getState() == PlanBatch.State.PLANNED) {
            batch.setState(PlanBatch.State.CANCELLED);
            batch.setFinishedAt(now);
            batch.setToldAt(now);
        } else if (batch.getState().active()) {
            for (PlanBatchItem item : items.findByBatchIdOrderByRowNo(batch.getId())) {
                if (PlanBatchQueue.CLAIMABLE.contains(item.getState())) {
                    item.setState(State.CANCELLED);
                    item.setFailureKind(null);
                    item.setMessage(null);
                    item.setNextTryAt(null);
                    item.setFinishedAt(now);
                }
            }
            // The worker ends the batch once the item being saved now is done.
            worker.wake();
        }
        return views.full(batch);
    }

    /** FR-90-22: the failed and left-out items again, with new tries. Saved items are never run again. */
    @Transactional
    public PlanBatchView retry(String key) {
        PlanBatch batch = locked(key);
        if (batch.getState().active()) {
            return views.full(batch);
        }
        if (batch.getUndoneAt() != null) {
            throw new BusinessRuleException("This batch was undone. Ask again to see it fresh.");
        }
        if (batch.getState() != PlanBatch.State.PARTLY_DONE) {
            throw new BusinessRuleException("There is nothing to retry in this batch.");
        }
        Set<Integer> there = new HashSet<>();
        int again = 0;
        for (PlanBatchItem item : items.findByBatchIdOrderByRowNo(batch.getId())) {
            // A left-out child goes only with its parent.
            if (PlanBatchViews.retryable(item.getState(), item.getFailureKind()) && there.containsAll(item.needs())) {
                if (item.getFailureKind() == FailureKind.CHANGED) {
                    // Retry means: save it over the newer value.
                    item.setBase(null);
                }
                item.setState(State.WAITING);
                item.setTries(0);
                item.setFailureKind(null);
                item.setMessage(null);
                item.setFinishedAt(null);
                there.add(item.getRowNo());
                again++;
            } else if (item.getResultId() != null || item.getState() == State.DONE) {
                there.add(item.getRowNo());
            }
        }
        if (again == 0) {
            throw new BusinessRuleException("These items need a change first. Choose Fix with the assistant.");
        }
        batch.setState(PlanBatch.State.QUEUED);
        batch.setFinishedAt(null);
        batch.setToldAt(null);
        batch.setRuns(batch.getRuns() + 1);
        worker.wake();
        return views.full(batch);
    }

    /**
     * FR-90-26: puts back every saved item, newest first, each on its own. The
     * new parents of an item that could not be undone stay too.
     */
    public BatchUndone undoAll(String key) {
        PlanBatch batch = owned(key);
        if (batch.getState().active()) {
            throw new BusinessRuleException("Stop this batch first, or wait until it ends.");
        }
        List<PlanBatchItem> all = items.findByBatchIdOrderByRowNo(batch.getId());
        Map<String, PlanBatchItem> byRequest = all.stream().collect(Collectors.toMap(PlanBatchItem::getRequestId, item -> item));
        Set<Integer> kept = new HashSet<>();
        List<String> notUndone = new ArrayList<>();
        int undone = 0;
        for (ConnectorChange change : changes.findByUserIdAndBatchIdOrderByIdDesc(batch.getUserId(), batch.getBatchKey())) {
            if (change.getUndoneAt() != null) {
                continue;
            }
            PlanBatchItem item = byRequest.get(change.getRequestId());
            String code = Objects.requireNonNullElse(change.getRecordCode(), item == null ? "" : PlanBatchPlanner.label(item.getKind()));
            if (item != null && kept.contains(item.getRowNo()) && "added".equals(change.getAction())) {
                notUndone.add(code + ": it holds an item that was not undone.");
                kept.addAll(item.needs());
                continue;
            }
            try {
                undone += undo.undoOne(change.getId()) ? 1 : 0;
            } catch (RuntimeException refused) {
                if (!PlanBatchErrors.refusal(refused)) {
                    log.warn("Batch {} change {} was not undone: {}", batch.getId(), change.getId(), refused.getClass().getSimpleName());
                }
                notUndone.add(PlanBatchErrors.refusal(refused) ? refused.getMessage() : code + ": " + PlanBatchErrors.TEMPORARY_TEXT);
                if (item != null) {
                    kept.add(item.getRowNo());
                    kept.addAll(item.needs());
                }
            }
        }
        if (notUndone.isEmpty()) {
            Instant now = clock.instant();
            transactions.executeWithoutResult(status -> batches.undone(batch.getId(), now));
            batch.setUndoneAt(now);
        }
        return new BatchUndone(undone, notUndone, views.full(batch));
    }

    // ------------------------------------------------------------------- support

    /** The first change of a batch, which undo_change takes to undo it all. */
    @Transactional(readOnly = true)
    public Optional<Long> firstChange(PlanBatch batch) {
        List<ConnectorChange> made = changes.findByUserIdAndBatchIdOrderByIdDesc(batch.getUserId(), batch.getBatchKey());
        return made.isEmpty() ? Optional.empty() : Optional.of(made.get(made.size() - 1).getId());
    }

    PlanBatch owned(String key) {
        return batches.findByBatchKeyAndUserId(key, lookup.userId()).orElseThrow(() -> unknown(key));
    }

    private PlanBatch locked(String key) {
        Long id = batches.idOf(key, lookup.userId()).orElseThrow(() -> unknown(key));
        return batches.lock(id).orElseThrow(() -> unknown(key));
    }

    private static ResourceNotFoundException unknown(String key) {
        return new ResourceNotFoundException("No batch has the id " + cut(key, 40) + ".");
    }
}
