package com.visionmapping.service.batch;

import com.visionmapping.dto.response.PlanBatchResponses.PlanBatchView;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.repository.PlanBatchRepository;
import com.visionmapping.web.StreamingResponder;
import java.time.Clock;
import java.util.concurrent.Semaphore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V90 (FR-90-24): sends the state of one batch while it is being saved, each
 * time it changes. At most 10 streams at once on this small server; one more
 * gets the state once, and the app then asks every 2 seconds.
 */
@Component
@RequiredArgsConstructor
public class PlanBatchEvents {

    static final int MAX_STREAMS = 10;
    static final long LOOK_MILLIS = 700;
    /** Under the time limit of a streamed answer; the app opens a new one. */
    static final int MAX_LOOKS = 340;
    /** About every 10 seconds something is sent, so a closed browser is noticed. */
    static final int PING_EVERY = 14;

    private final PlanBatchService service;
    private final PlanBatchViews views;
    private final PlanBatchRepository batches;
    private final TransactionTemplate transactions;
    private final Clock clock;
    private final Semaphore streams = new Semaphore(MAX_STREAMS);

    /** Checked as the signed-in person now; the stream then runs on another thread. */
    public StreamingResponder.EventSource of(String key) {
        Long id = service.owned(key).getId();
        return events -> {
            if (!streams.tryAcquire()) {
                events.send("batch", look(id, false));
                return;
            }
            try {
                PlanBatchView last = null;
                for (int looks = 0; looks < MAX_LOOKS && events.isOpen(); looks++) {
                    PlanBatchView now = look(id, looks % PING_EVERY == 0);
                    if (!now.equals(last)) {
                        events.send("batch", now);
                        last = now;
                    } else if (looks % PING_EVERY == 0) {
                        events.send("ping", "");
                    }
                    if (!PlanBatch.State.valueOf(now.state()).active() && now.summaryMessageId() != null || ended(now)) {
                        break;
                    }
                    Thread.sleep(LOOK_MILLIS);
                }
                events.send("end", "");
            } catch (InterruptedException stopped) {
                Thread.currentThread().interrupt();
            } finally {
                streams.release();
            }
        };
    }

    /** Ended a while ago, or with no chat to write in: no end message will come. */
    private boolean ended(PlanBatchView now) {
        return !PlanBatch.State.valueOf(now.state()).active()
                && (now.conversationId() == null || now.finishedAt() == null
                    || now.finishedAt().isBefore(clock.instant().minusSeconds(60)));
    }

    private PlanBatchView look(Long id, boolean watching) {
        return java.util.Objects.requireNonNull(transactions.execute(status -> {
            if (watching) {
                batches.watched(id, clock.instant());
            }
            return views.full(batches.findById(id).orElseThrow());
        }));
    }
}
