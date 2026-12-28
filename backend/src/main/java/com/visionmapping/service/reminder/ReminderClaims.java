package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ReminderSend;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.entity.enums.ReminderReason;
import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.ReminderSendRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V87 (FR-87-09, BR-87-2, NFR-87-07): decides which reminders to send now and
 * writes that down before anything is sent. The person's row is locked for that
 * moment, so two servers never send the same reminder; a crash after it can
 * lose one reminder but never repeats it.
 */
@Service
@RequiredArgsConstructor
class ReminderClaims {

    static final int MAX_TRIES = 3;
    static final int RETRY_HOURS = 3;

    /** One reminder this server may now send. */
    record Claim(Long sendId, Long userId, ReminderKind kind, ReminderChannel channel, LocalDate day) {
    }

    /** A kind whose hour has come, and the last day it was handled. */
    private record Due(ReminderKind kind, int hour, @Nullable LocalDate lastDay) {
    }

    private final AppUserRepository users;
    private final ReminderSendRepository sends;
    private final ReminderHours hours;
    private final ReminderQuiet quiet;
    private final Clock clock;

    @Transactional
    public List<Claim> claim(Long userId, Instant now) {
        AppUser user = users.findById(userId).orElse(null);
        if (user == null || user.getReminderTimeZone() == null || user.getStatus() != UserStatus.ACTIVE) {
            return List.of();
        }
        ZonedDateTime local = now.atZone(ReminderLinkActions.zone(user));
        if (user.remindersPausedOn(local.toLocalDate())) {
            return List.of();
        }
        List<Due> due = due(user, local);
        if (due.isEmpty()) {
            return List.of();
        }
        users.findByIdForReminders(userId);
        LocalDate today = local.toLocalDate();
        List<Claim> claims = new ArrayList<>();
        // Someone with only a weekly or a report reminder has nothing that rests.
        boolean returnDue = ReminderSwitches.of(user).everyDay() && quiet.update(user, today);
        for (Due one : due) {
            Due actual = duringQuiet(user, one, returnDue, today);
            for (ReminderChannel channel : actual == null ? List.<ReminderChannel>of() : channels(user)) {
                ReminderSend send = claimed(user, actual, channel, local);
                if (send != null) {
                    claims.add(new Claim(send.getId(), userId, send.getKind(), channel, today));
                }
            }
            handled(user, one.kind(), today);
        }
        return claims;
    }

    /** V118 (FR-118-18): with the reason when it was not sent, so the Reminders card can say it. */
    @Transactional
    public void finish(Long sendId, ReminderSendState state, @Nullable ReminderReason reason) {
        // The account may have been deleted while the email was on its way.
        sends.findById(sendId).ifPresent(send -> {
            send.setState(state);
            send.setReason(state == ReminderSendState.SENT ? null : reason);
            send.setSentAt(state == ReminderSendState.SENT ? Instant.now(clock) : null);
        });
    }

    /** Kinds at or after their hour that are new today, or that may still be tried again. */
    private List<Due> due(AppUser user, ZonedDateTime local) {
        LocalDate today = local.toLocalDate();
        List<Due> due = new ArrayList<>();
        if (MorningReminder.wanted(user, today) || ReminderSwitches.of(user).everyDay()) {
            due.add(new Due(ReminderKind.MORNING, hours.morning(user), user.getLastReminderOn()));
        }
        if (user.isReminderEvening()) {
            due.add(new Due(ReminderKind.EVENING, hours.evening(user), user.getLastEveningReminderOn()));
        }
        return due.stream().filter(one -> local.getHour() >= one.hour())
                .filter(one -> !today.equals(one.lastDay()) || mayRetry(one, local)).toList();
    }

    /** FR-87-25, FR-87-29: what a reminder becomes while the person's reminders rest; null when it stays away. */
    @Nullable
    private static Due duringQuiet(AppUser user, Due due, boolean returnDue, LocalDate today) {
        if (!ReminderQuiet.resting(user, today)) {
            return due;
        }
        if (due.kind() == ReminderKind.EVENING) {
            return null;
        }
        if (returnDue) {
            return new Due(ReminderKind.RETURN, due.hour(), due.lastDay());
        }
        return MorningReminder.reportDue(user, today) ? due : null;
    }

    /** FR-87-20: the same hours and rules for each place the person chose. */
    private static List<ReminderChannel> channels(AppUser user) {
        return switch (user.getReminderPlace()) {
            case EMAIL -> List.of(ReminderChannel.EMAIL);
            case DEVICE -> List.of(ReminderChannel.PUSH);
            case BOTH -> List.of(ReminderChannel.EMAIL, ReminderChannel.PUSH);
        };
    }

    private static boolean mayRetry(Due due, ZonedDateTime local) {
        return local.isBefore(local.toLocalDate().atTime(LocalTime.of(due.hour(), 0)).plusHours(RETRY_HOURS).atZone(local.getZone()));
    }

    @Nullable
    private ReminderSend claimed(AppUser user, Due due, ReminderChannel channel, ZonedDateTime local) {
        LocalDate today = local.toLocalDate();
        ReminderSend send = sends.findByUser_IdAndDayAndKindAndChannel(user.getId(), today, due.kind(), channel).orElse(null);
        if (send == null) {
            // Handled without a row: sent this morning by the version before V87, or this channel was added later in the day.
            return today.equals(due.lastDay()) ? null : sends.save(ReminderSend.builder().user(user).day(today).kind(due.kind())
                    .channel(channel).state(ReminderSendState.CLAIMED).tries(1).build());
        }
        if (send.getState() != ReminderSendState.FAILED || send.getTries() >= MAX_TRIES || !mayRetry(due, local)) {
            return null;
        }
        send.setState(ReminderSendState.CLAIMED);
        send.setTries(send.getTries() + 1);
        return send;
    }

    private static void handled(AppUser user, ReminderKind kind, LocalDate today) {
        if (kind == ReminderKind.EVENING) {
            user.setLastEveningReminderOn(today);
        } else {
            user.setLastReminderOn(today);
        }
    }
}
