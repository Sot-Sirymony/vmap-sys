package com.visionmapping.service.batch;

import com.visionmapping.repository.ConnectorRequestRepository;
import com.visionmapping.repository.PlanBatchRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** V90 (NFR-90-08): ended batches are kept 90 days, answers to request ids 24 hours, and an old plan expires. */
@Component
@RequiredArgsConstructor
public class PlanBatchJobs {

    static final Duration KEPT = Duration.ofDays(90);
    public static final Duration REQUESTS_KEPT = Duration.ofHours(24);

    private final PlanBatchRepository batches;
    private final ConnectorRequestRepository requests;
    private final Clock clock;

    @Scheduled(cron = "${app.batch.cleanup-cron:0 35 4 * * *}")
    @Transactional
    public void deleteOld() {
        Instant now = clock.instant();
        batches.expire(now);
        batches.deleteEndedBefore(now.minus(KEPT));
        requests.deleteOlderThan(now.minus(REQUESTS_KEPT));
    }
}
