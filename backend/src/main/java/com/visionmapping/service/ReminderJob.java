package com.visionmapping.service;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.reminder.ReminderRunner;
import java.time.Clock;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** FR-77 and V19 RM-FR-49: finds who has daily or report reminders on. Whether today's is due is ReminderRunner's call. */
@Slf4j
@Component
@RequiredArgsConstructor
class ReminderJob {

    private final AppUserRepository appUserRepository;
    private final ReminderRunner reminderRunner;
    private final Clock clock;

    @Scheduled(cron = "${app.reminders.cron:0 */15 * * * *}")
    public void run() {
        Instant now = Instant.now(clock);
        for (AppUser user : appUserRepository.findWithRemindersOn(UserStatus.ACTIVE)) {
            try {
                reminderRunner.remindIfDue(user.getId(), now);
            } catch (RuntimeException exception) {
                // Broad on purpose: one user's failure must not stop the reminders
                // of everyone after them. The cause is logged with its stack trace.
                log.error("Could not process the reminder for user {}", user.getId(), exception);
            }
        }
    }
}
