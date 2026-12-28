package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ReminderSend;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.repository.ReminderSendRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** V87 (FR-87-32, FR-87-33): what Growth metrics counts about reminders. Never a title or any text. */
@Component
@RequiredArgsConstructor
public class ReminderCounts {

    static final Duration CAME_BACK = Duration.ofHours(24);

    private final ReminderSendRepository sends;
    private final Clock clock;

    /** A link was pressed: counted on the newest message sent on its channel, also when it is undone later. */
    void used(AppUser user, ReminderChannel channel) {
        sends.findFirstByUser_IdAndChannelAndStateOrderBySentAtDesc(user.getId(), channel, ReminderSendState.SENT)
                .ifPresent(send -> send.setActionsUsed(send.getActionsUsed() + 1));
    }

    /** The person turned the last reminder off, in a message or in the settings. Counted once a day. */
    public void turnedOff(AppUser user, ReminderChannel channel) {
        chose(user, channel, ReminderKind.TURNED_OFF);
    }

    /** V118 (BO-118-5): TURNED_OFF, LESS or PAUSED, once a day. */
    void chose(AppUser user, ReminderChannel channel, ReminderKind choice) {
        LocalDate today = LocalDate.now(clock.withZone(ReminderLinkActions.zone(user)));
        if (sends.findByUser_IdAndDayAndKindAndChannel(user.getId(), today, choice, channel).isEmpty()) {
            sends.save(ReminderSend.builder().user(user).day(today).kind(choice).channel(channel)
                    .state(ReminderSendState.SKIPPED).build());
        }
    }

    void undone(AppUser user, ReminderChannel channel, ReminderKind choice) {
        LocalDate today = LocalDate.now(clock.withZone(ReminderLinkActions.zone(user)));
        sends.findByUser_IdAndDayAndKindAndChannel(user.getId(), today, choice, channel).ifPresent(sends::delete);
    }

    /** BO-87-5: a visit to Today within 24 hours of a message. */
    void cameBack(Long userId, Instant now) {
        sends.markReturned(userId, now, now.minus(CAME_BACK));
    }
}
