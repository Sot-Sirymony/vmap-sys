package com.visionmapping.service.reminder;

import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderReason;
import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.repository.PushDeviceRepository;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.push.PushNotifier;
import com.visionmapping.service.reminder.ReminderClaims.Claim;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * FR-77 and V87: sends what is due for one person. Claim, write, send and note
 * the result are separate steps, so no database lock is held while a mail
 * server answers.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ReminderRunner {

    private final ReminderClaims claims;
    private final ReminderComposer composer;
    private final ReminderMailer mailer;
    private final PushNotifier notifier;
    private final PushDeviceRepository devices;

    /** Called by the job once per user, so one user's failure stays theirs. */
    public void remindIfDue(Long userId, Instant now) {
        for (Claim claim : claims.claim(userId, now)) {
            try {
                send(claim);
            } catch (RuntimeException exception) {
                // Broad on purpose: a morning message that cannot be written must not stop the evening one.
                log.error("Could not send the {} reminder for user {}", claim.kind(), userId, exception);
                claims.finish(claim.sendId(), ReminderSendState.FAILED, null);
            }
        }
    }

    private void send(Claim claim) {
        if (claim.channel() == ReminderChannel.PUSH) {
            composer.note(claim).ifPresentOrElse(
                    notice -> notifier.send(claim.userId(), notice, state -> claims.finish(claim.sendId(), state, deviceReason(claim.userId(), state))),
                    () -> claims.finish(claim.sendId(), ReminderSendState.SKIPPED, ReminderReason.NOTHING_TO_SAY));
            return;
        }
        Optional<ReminderComposer.Delivery> delivery = composer.compose(claim);
        if (delivery.isEmpty()) {
            claims.finish(claim.sendId(), ReminderSendState.SKIPPED, ReminderReason.NOTHING_TO_SAY);
            return;
        }
        mailer.send(delivery.get().address(), delivery.get().mail(), state -> claims.finish(claim.sendId(), state,
                state == ReminderSendState.SKIPPED ? ReminderReason.NO_MAIL_SERVER : ReminderReason.MAIL_NOT_TAKEN));
    }

    private ReminderReason deviceReason(Long userId, ReminderSendState state) {
        if (state == ReminderSendState.FAILED) {
            return ReminderReason.DEVICE_NOT_REACHED;
        }
        return devices.existsByUser_IdAndStoppedAtIsNotNull(userId) ? ReminderReason.DEVICE_STOPPED : ReminderReason.NO_DEVICE;
    }
}
