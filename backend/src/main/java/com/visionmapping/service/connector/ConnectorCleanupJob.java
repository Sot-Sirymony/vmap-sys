package com.visionmapping.service.connector;

import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.repository.ConnectorPreviewRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * V72.1 (FR-72.1-33): the daily clean-up of the connector's change history
 * (kept 90 days) and of timeline previews (a day after they end).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ConnectorCleanupJob {

    static final Duration CHANGES_KEPT = Duration.ofDays(90);
    static final Duration PREVIEW_KEPT = Duration.ofDays(1);

    private final ConnectorChangeRepository changes;
    private final ConnectorPreviewRepository previews;
    private final Clock clock;

    @Scheduled(cron = "${app.connector.cleanup-cron:0 5 4 * * *}")
    @Transactional
    public void deleteOld() {
        Instant now = clock.instant();
        int oldChanges = changes.deleteOlderThan(now.minus(CHANGES_KEPT));
        int oldPreviews = previews.deleteExpiredBefore(now.minus(PREVIEW_KEPT));
        if (oldChanges + oldPreviews > 0) {
            log.info("Deleted {} old connector changes and {} old timeline previews", oldChanges, oldPreviews);
        }
    }
}
