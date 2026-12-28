package com.visionmapping.service.reminder;

import com.visionmapping.repository.PushDeviceRepository;
import com.visionmapping.repository.ReminderLinkRepository;
import com.visionmapping.repository.ReminderSendRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** V87 (FR-87-33): counts are kept for 90 days, and an ended link for a week, so the page can still say why it ended. */
@Component
@RequiredArgsConstructor
class ReminderCleanupJob {

    static final int SENDS_KEPT_DAYS = 90;
    static final Duration LINK_KEPT = Duration.ofDays(7);
    /** V118 (FR-118-20). */
    static final Duration STOPPED_DEVICE_KEPT = Duration.ofDays(30);

    private final ReminderSendRepository sends;
    private final ReminderLinkRepository links;
    private final PushDeviceRepository devices;
    private final Clock clock;

    @Scheduled(cron = "${app.reminders.cleanup-cron:0 25 4 * * *}")
    @Transactional
    public void deleteOld() {
        sends.deleteByDayBefore(LocalDate.now(clock).minusDays(SENDS_KEPT_DAYS));
        links.deleteByExpiresAtBefore(Instant.now(clock).minus(LINK_KEPT));
        devices.deleteByStoppedAtBefore(Instant.now(clock).minus(STOPPED_DEVICE_KEPT));
    }
}
