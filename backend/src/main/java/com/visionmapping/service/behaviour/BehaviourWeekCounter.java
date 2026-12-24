package com.visionmapping.service.behaviour;

import com.visionmapping.entity.BehaviourWeekCount;
import com.visionmapping.repository.BehaviourWeekCountRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V92 (FR-92-39): adds one to this week's count, with no link to any person.
 * In its own transaction and never failing the caller (NFR-92-04).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BehaviourWeekCounter {

    /** What is counted. */
    public enum Kind { WARNING, VERIFY_ASKED, VERIFIED, FAILED }

    private final BehaviourWeekCountRepository weeks;
    private final Clock clock;
    private final PlatformTransactionManager transactions;

    public void add(Kind kind) {
        TransactionTemplate own = new TransactionTemplate(transactions);
        own.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        try {
            own.executeWithoutResult(status -> count(kind));
        } catch (RuntimeException exception) {
            // A count is never worth a failed request; the next one is counted again.
            log.warn("Could not count a behaviour check {} for this week", kind, exception);
        }
    }

    private void count(Kind kind) {
        LocalDate week = BehaviourSettingsService.weekStart(LocalDate.now(clock.withZone(ZoneOffset.UTC)));
        BehaviourWeekCount row = weeks.findById(week).orElseGet(() -> BehaviourWeekCount.builder().weekStart(week).build());
        switch (kind) {
            case WARNING -> row.setWarnings(row.getWarnings() + 1);
            case VERIFY_ASKED -> row.setVerifyAsked(row.getVerifyAsked() + 1);
            case VERIFIED -> row.setVerified(row.getVerified() + 1);
            case FAILED -> row.setFailed(row.getFailed() + 1);
        }
        weeks.saveAndFlush(row);
    }
}
