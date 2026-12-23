package com.visionmapping.service.emailsignin;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** V93 (NFR-93-09): the daily clean-up of used and old sign-in emails. */
@Slf4j
@Component
@RequiredArgsConstructor
public class EmailSignInCleanupJob {

    private final EmailSignInService emailSignIn;

    @Scheduled(cron = "${app.email-sign-in.cleanup-cron:0 50 3 * * *}")
    public void deleteOld() {
        int deleted = emailSignIn.deleteOld();
        if (deleted > 0) {
            log.info("Deleted {} old email sign-in requests", deleted);
        }
    }
}
