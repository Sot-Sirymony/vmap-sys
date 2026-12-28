package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.ReminderSettingsResponse.LastReminder;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.PushDevice;
import com.visionmapping.entity.ReminderSend;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.entity.enums.ReminderReason;
import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.repository.PushDeviceRepository;
import com.visionmapping.repository.ReminderSendRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/** V118 (FR-118-18 to FR-118-21): what became of a person's last reminders. Reads only; never a text or an address. */
@Component
@RequiredArgsConstructor
public class ReminderHistory {

    private static final List<ReminderKind> MESSAGES = List.of(ReminderKind.MORNING, ReminderKind.EVENING, ReminderKind.RETURN);
    /** An older failure says nothing about today. */
    private static final int FAILURE_COUNTS_DAYS = 7;

    private final ReminderSendRepository sends;
    private final PushDeviceRepository devices;
    private final Clock clock;

    /** Null when reminders are off or none was due yet. */
    @Nullable
    public LastReminder last(AppUser user) {
        if (!user.isAnyReminderOn()) {
            return null;
        }
        LocalDate today = today(user);
        List<ReminderSend> rows = handled(user);
        ReminderSend newest = rows.stream().filter(row -> !nothingToSay(row)).findFirst().orElse(null);
        if (newest != null && newest.getDay().equals(today)) {
            return told(newest, rows);
        }
        if (rows.stream().anyMatch(row -> row.getDay().equals(today))) {
            return new LastReminder("NOTHING_TO_SAY", null, List.of(), List.of(), null);
        }
        if (ReminderSwitches.of(user).everyDay() && ReminderQuiet.resting(user, today)) {
            return new LastReminder("RESTING", null, List.of(), List.of(), user.isReminderQuiet() ? null : user.getReminderRestartOn());
        }
        return newest == null ? null : told(newest, rows);
    }

    /** FR-118-21: two failed days in a row, or a device that no longer takes notifications. */
    public boolean notArriving(AppUser user) {
        if (!user.isAnyReminderOn()) {
            return false;
        }
        if (user.getReminderPlace().device() && devices.existsByUser_IdAndStoppedAtIsNotNull(user.getId())) {
            return true;
        }
        LocalDate since = today(user).minusDays(FAILURE_COUNTS_DAYS);
        // What failed on devices before the newest one was turned on is mended.
        Instant mended = devices.findByUser_IdAndStoppedAtIsNullOrderByCreatedAtAscIdAsc(user.getId()).stream().map(PushDevice::getCreatedAt)
                .max(Instant::compareTo).orElse(Instant.EPOCH);
        List<ReminderSend> tried = handled(user).stream().filter(row -> !nothingToSay(row))
                .filter(row -> row.getChannel() != ReminderChannel.PUSH || row.getUpdatedAt().isAfter(mended)).toList();
        List<LocalDate> days = tried.stream().map(ReminderSend::getDay).distinct().limit(2).toList();
        return days.size() == 2 && days.get(0).isAfter(since)
                && tried.stream().noneMatch(row -> days.contains(row.getDay()) && row.getState() == ReminderSendState.SENT);
    }

    /** Newest first, without what is on its way at this moment. */
    private List<ReminderSend> handled(AppUser user) {
        return sends.findTop40ByUser_IdAndKindInOrderByDayDescIdDesc(user.getId(), MESSAGES).stream()
                .filter(row -> row.getState() != ReminderSendState.CLAIMED).toList();
    }

    private static LastReminder told(ReminderSend newest, List<ReminderSend> rows) {
        List<ReminderSend> message = rows.stream()
                .filter(row -> row.getDay().equals(newest.getDay()) && row.getKind() == newest.getKind()).toList();
        List<String> places = message.stream().filter(row -> row.getState() == ReminderSendState.SENT)
                .map(row -> row.getChannel().name()).sorted().toList();
        List<String> reasons = message.stream().filter(row -> row.getState() != ReminderSendState.SENT)
                .map(ReminderSend::getReason).filter(Objects::nonNull).map(Enum::name).sorted().toList();
        Instant at = message.stream().map(row -> row.getSentAt() == null ? row.getUpdatedAt() : row.getSentAt())
                .max(Instant::compareTo).orElse(null);
        return new LastReminder(places.isEmpty() ? "FAILED" : "SENT", at, places, reasons, null);
    }

    /** Rows from before V118 have no reason; most of them had nothing to say. */
    private static boolean nothingToSay(ReminderSend row) {
        return row.getState() == ReminderSendState.SKIPPED
                && (row.getReason() == null || row.getReason() == ReminderReason.NOTHING_TO_SAY);
    }

    private LocalDate today(AppUser user) {
        return LocalDate.now(clock.withZone(ReminderLinkActions.zone(user)));
    }
}
