package com.visionmapping.service.ai.assistant;

import com.visionmapping.repository.AssistantToolCallRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * V83: changes nobody approved within 30 minutes expire (FR-83-10), and the
 * assistant's tool call log is kept 90 days (FR-83-29).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AssistantCleanupJob {

    static final Duration CALLS_KEPT = Duration.ofDays(90);

    private final AssistantToolCallRepository calls;
    private final Clock clock;

    @Scheduled(fixedDelayString = "${app.assistant.expire-sweep-ms:300000}", initialDelayString = "${app.assistant.expire-sweep-ms:300000}")
    @Transactional
    public int expireUnanswered() {
        Instant now = clock.instant();
        return calls.expireOlderThan(now.minus(AssistantToolLoop.APPROVAL_LIFETIME), now);
    }

    @Scheduled(cron = "${app.assistant.cleanup-cron:0 15 4 * * *}")
    @Transactional
    public int deleteOld() {
        int gone = calls.deleteOlderThan(clock.instant().minus(CALLS_KEPT));
        if (gone > 0) {
            log.info("Deleted {} old assistant tool calls", gone);
        }
        return gone;
    }
}
