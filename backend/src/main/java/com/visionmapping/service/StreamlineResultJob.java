package com.visionmapping.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * V45 (FR-45-02): once a day, fixes the result of each review completed 90 days
 * ago. Each review runs in its own transaction, so one bad review cannot stop the
 * rest; a review that already has a result is skipped (NFR-45-02).
 */
@Slf4j
@Component
@RequiredArgsConstructor
class StreamlineResultJob {

    private final StreamlineResults results;

    @Scheduled(cron = "${app.streamline-results.cron:0 17 3 * * *}")
    public void run() {
        for (Long reviewId : results.dueReviewIds()) {
            try {
                results.snapshot(reviewId);
            } catch (RuntimeException exception) {
                log.error("Could not save the 90-day result of Streamline review {}", reviewId, exception);
            }
        }
    }
}
