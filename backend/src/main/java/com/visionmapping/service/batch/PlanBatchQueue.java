package com.visionmapping.service.batch;

import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem;
import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.repository.PlanBatchItemRepository;
import com.visionmapping.repository.PlanBatchItemRepository.Step;
import com.visionmapping.repository.PlanBatchRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * V90 (FR-90-12 to FR-90-16, FR-90-21): which item is saved next. The batch row
 * is locked while an item is chosen, and the item is taken with a token and a
 * lease, so two workers never save one item, and an item of a stopped server is
 * taken again when its lease ends.
 */
@Component
@RequiredArgsConstructor
public class PlanBatchQueue {

    /** Automatic tries after the first one (D-90-3). */
    public static final int MAX_TRIES = 5;
    /** Longer than the time limit of one save, so a live save never loses its item. */
    static final Duration LEASE = Duration.ofSeconds(90);
    static final Set<State> CLAIMABLE = EnumSet.of(State.WAITING, State.RETRYING);
    static final Set<PlanBatch.State> ACTIVE = EnumSet.of(PlanBatch.State.QUEUED, PlanBatch.State.RUNNING);

    private final PlanBatchRepository batches;
    private final PlanBatchItemRepository items;
    private final Clock clock;

    /** One item to save, with the token that proves it is still ours. */
    public record Claim(Long batchId, Long itemId, String token) {
    }

    /** What a look at a batch gave: an item to save, or only that something moved (a row was settled, or the batch ended). */
    public record Next(@Nullable Claim claim, boolean moved) {
    }

    /** The batches at the front of each person's queue (BR-90-5), oldest first. */
    @Transactional(readOnly = true)
    public List<Long> front() {
        Set<Long> people = new HashSet<>();
        return batches.inOrder(ACTIVE).stream().filter(batch -> people.add(batch.getUserId())).map(PlanBatch::getId).toList();
    }

    /** Takes the next item of a batch that may be saved now, or ends the batch when none is left. */
    @Transactional
    public Next claim(Long batchId) {
        PlanBatch batch = batches.lock(batchId).orElse(null);
        if (batch == null || !batch.getState().active()) {
            return new Next(null, false);
        }
        Instant now = clock.instant();
        List<Step> steps = items.steps(batchId);
        Map<Integer, State> states = new HashMap<>();
        Map<Integer, Boolean> usable = new HashMap<>();
        Set<String> busy = new HashSet<>();
        boolean open = false;
        boolean moved = false;
        for (Step step : steps) {
            states.put(step.rowNo(), step.state());
        }
        for (Step step : steps) {
            if (!step.state().open()) {
                continue;
            }
            Boolean ready = parentsReady(batchId, step, states, usable);
            if (Boolean.FALSE.equals(ready) && step.state() != State.RUNNING) {
                skip(step, now);
                states.put(step.rowNo(), State.SKIPPED);
                moved = true;
                continue;
            }
            if (step.exclusive() && open) {
                return new Next(null, moved);
            }
            boolean mayRun = Boolean.TRUE.equals(ready) && !busy.contains(step.lane()) && due(step, now);
            if (mayRun) {
                return new Next(take(batch, step, now), true);
            }
            open = true;
            busy.add(step.lane());
            if (step.exclusive()) {
                return new Next(null, moved);
            }
        }
        if (!open) {
            end(batch, now);
            moved = true;
        }
        return new Next(null, moved);
    }

    /** null while a parent is still open; false when one was not added for good. */
    @Nullable
    private Boolean parentsReady(Long batchId, Step step, Map<Integer, State> states, Map<Integer, Boolean> usable) {
        for (Integer parent : PlanBatchItem.rows(step.dependsOn())) {
            State state = states.getOrDefault(parent, State.FAILED);
            if (state.open()) {
                return null;
            }
            boolean there = state == State.DONE || state == State.SKIPPED && usable.computeIfAbsent(parent,
                    row -> items.findByBatchIdOrderByRowNo(batchId).stream()
                            .anyMatch(item -> item.getRowNo() == row && item.getResultId() != null));
            if (!there) {
                return false;
            }
        }
        return true;
    }

    private static boolean due(Step step, Instant now) {
        return switch (step.state()) {
            case WAITING -> true;
            case RETRYING -> step.nextTryAt() == null || !step.nextTryAt().isAfter(now);
            case RUNNING -> step.leaseUntil() != null && step.leaseUntil().isBefore(now);
            default -> false;
        };
    }

    @Nullable
    private Claim take(PlanBatch batch, Step step, Instant now) {
        PlanBatchItem item = items.findById(step.id()).orElseThrow();
        if (item.getTries() > MAX_TRIES) {
            // It stopped the server each time; it waits for the person instead.
            fail(item, FailureKind.TEMPORARY, PlanBatchErrors.TEMPORARY_TEXT, now);
            return null;
        }
        String token = UUID.randomUUID().toString();
        if (batch.getState() == PlanBatch.State.QUEUED) {
            batch.setState(PlanBatch.State.RUNNING);
            if (batch.getStartedAt() == null) {
                batch.setStartedAt(now);
            }
        }
        return items.claim(step.id(), token, now.plus(LEASE), now, CLAIMABLE) == 1
                ? new Claim(batch.getId(), step.id(), token) : null;
    }

    /** FR-90-16. */
    private void skip(Step step, Instant now) {
        PlanBatchItem item = items.findById(step.id()).orElseThrow();
        String parent = items.findByBatchIdOrderByRowNo(item.getBatchId()).stream()
                .filter(each -> item.needs().contains(each.getRowNo()) && each.getResultId() == null)
                .findFirst().map(PlanBatchItem::getKind).orElse("");
        item.setState(State.SKIPPED);
        item.setFailureKind(FailureKind.NOT_FOUND);
        item.setMessage("Skipped: its " + PlanBatchPlanner.label(parent) + " was not added.");
        item.setFinishedAt(now);
    }

    private void end(PlanBatch batch, Instant now) {
        List<PlanBatchItem> all = items.findByBatchIdOrderByRowNo(batch.getId());
        boolean cancelled = all.stream().anyMatch(item -> item.getState() == State.CANCELLED);
        boolean missing = all.stream().anyMatch(item -> item.getState() == State.FAILED
                || item.getState() == State.SKIPPED && item.getFailureKind() != null);
        batch.setState(cancelled ? PlanBatch.State.CANCELLED : missing ? PlanBatch.State.PARTLY_DONE : PlanBatch.State.DONE);
        batch.setFinishedAt(now);
    }

    /** FR-90-20, FR-90-21: a temporary failure is tried again later; any other is final. */
    @Transactional
    public void failed(Claim claim, PlanBatchErrors.Failure failure) {
        items.lockClaimed(claim.itemId(), claim.token()).ifPresent(item -> {
            Instant now = clock.instant();
            if (failure.kind() == FailureKind.TEMPORARY && item.getTries() <= MAX_TRIES) {
                item.setState(State.RETRYING);
                item.setFailureKind(FailureKind.TEMPORARY);
                item.setMessage(failure.message());
                item.setNextTryAt(now.plus(wait(item.getTries())));
                item.setClaimToken(null);
                item.setLeaseUntil(null);
            } else {
                fail(item, failure.kind(), failure.message(), now);
            }
        });
    }

    private static void fail(PlanBatchItem item, FailureKind kind, String message, Instant now) {
        item.setState(State.FAILED);
        item.setFailureKind(kind);
        item.setMessage(message == null ? null : message.length() <= 1000 ? message : message.substring(0, 1000));
        item.setClaimToken(null);
        item.setLeaseUntil(null);
        item.setNextTryAt(null);
        item.setFinishedAt(now);
    }

    /** 2, 4, 8, 16 and 32 seconds, 20% more or less, so waiting items do not all come back at once. */
    static Duration wait(int tries) {
        double seconds = Math.pow(2, Math.min(Math.max(tries, 1), MAX_TRIES));
        return Duration.ofMillis(Math.round(seconds * 1000 * ThreadLocalRandom.current().nextDouble(0.8, 1.2)));
    }

    @Transactional(readOnly = true)
    public boolean active(Long batchId) {
        return batches.findById(batchId).filter(batch -> batch.getState().active()).isPresent();
    }

    @Transactional(readOnly = true)
    public Optional<Instant> nextTry() {
        return items.nextTry();
    }
}
