package com.visionmapping.service.batch;

import jakarta.annotation.PreDestroy;
import java.time.Clock;
import java.time.Duration;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * V90 (FR-90-12, FR-90-14): saves the items of approved batches in the
 * background, at most app.batch.parallel at once on this server. A timer looks
 * again every few seconds, so a restart goes on where it stopped.
 */
@Slf4j
@Component
public class PlanBatchWorker {

    private final PlanBatchQueue queue;
    private final PlanBatchRunner runner;
    private final PlanBatchTeller teller;
    private final Clock clock;
    private final boolean background;
    private final int parallel;
    private final Semaphore slots;
    private final ScheduledThreadPoolExecutor threads;
    private final AtomicInteger waiting = new AtomicInteger();

    public PlanBatchWorker(PlanBatchQueue queue, PlanBatchRunner runner, PlanBatchTeller teller, Clock clock,
                           @Value("${app.batch.background:true}") boolean background, @Value("${app.batch.parallel:3}") int parallel) {
        this.queue = queue;
        this.runner = runner;
        this.teller = teller;
        this.clock = clock;
        this.background = background;
        this.parallel = Math.max(1, parallel);
        this.slots = new Semaphore(this.parallel, true);
        this.threads = new ScheduledThreadPoolExecutor(this.parallel, task -> {
            Thread thread = new Thread(task, "plan-batch");
            thread.setDaemon(true);
            return thread;
        });
        this.threads.setRemoveOnCancelPolicy(true);
        this.threads.setExecuteExistingDelayedTasksAfterShutdownPolicy(false);
    }

    /** Starts work now, or once the change that made it is saved. */
    public void wake() {
        if (!background) {
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    start();
                }
            });
        } else {
            start();
        }
    }

    /** After a restart, and for the tries whose waiting time is over. */
    @Scheduled(cron = "${app.batch.cron:*/15 * * * * *}")
    public void sweep() {
        start();
    }

    private void start() {
        // One waiting task for each thread is enough: each works until nothing is left.
        while (waiting.get() < parallel) {
            waiting.incrementAndGet();
            threads.execute(this::help);
        }
    }

    private void work() {
        try {
            drain();
            queue.nextTry().ifPresent(at -> {
                long wait = Math.max(200, Duration.between(clock.instant(), at).toMillis());
                threads.schedule(this::work, Math.min(wait, 60_000), TimeUnit.MILLISECONDS);
            });
        } catch (RuntimeException unavailable) {
            // The database may be away for a moment; the timer comes back.
            log.warn("The batch worker stopped for now: {}", unavailable.getClass().getSimpleName());
        }
    }

    /** Saves every item that may be saved now, one after another, and says so when a batch ends. */
    public void drain() {
        boolean worked = true;
        while (worked && !Thread.currentThread().isInterrupted()) {
            worked = false;
            for (Long batchId : queue.front()) {
                worked |= one(batchId);
            }
        }
        teller.tellEnded();
    }

    /** Works on one batch until it ends or the time is over, waiting for its turn and its retries (apply_plan_changes). */
    public void drain(Long batchId, Duration atMost) {
        long until = System.nanoTime() + atMost.toNanos();
        try {
            while (System.nanoTime() < until && queue.active(batchId)) {
                if (!queue.front().contains(batchId) || !one(batchId)) {
                    Thread.sleep(200);
                }
            }
        } catch (InterruptedException stopped) {
            Thread.currentThread().interrupt();
        }
        teller.tellEnded();
    }

    private boolean one(Long batchId) {
        slots.acquireUninterruptibly();
        try {
            PlanBatchQueue.Next next = queue.claim(batchId);
            if (next.claim() != null) {
                if (background && waiting.compareAndSet(0, 1)) {
                    // Another lane may be free: one more thread looks, and calls the next in its turn.
                    threads.execute(this::help);
                }
                runner.run(next.claim());
            }
            return next.moved();
        } finally {
            slots.release();
        }
    }

    private void help() {
        waiting.decrementAndGet();
        work();
    }

    @PreDestroy
    void stop() {
        threads.shutdown();
        try {
            if (!threads.awaitTermination(10, TimeUnit.SECONDS)) {
                threads.shutdownNow();
            }
        } catch (InterruptedException stopped) {
            Thread.currentThread().interrupt();
        }
    }
}
