package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.util.UserScope;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V87 (FR-87-25 to FR-87-28): a quiet spell is three days without a change by
 * the person or a visit to Today. Reminders rest then, three return messages go
 * out, and after the next visit they start again by themselves the day after.
 */
@Service
@RequiredArgsConstructor
public class ReminderQuiet {

    /** The days of a quiet spell with a return message; the last one says it is the last. */
    static final int LAST_MESSAGE_DAY = 14;
    static final Duration SEEN_AGAIN = Duration.ofMinutes(10);

    /**
     * The person's own last change. A task the repeat job made, and its step's
     * progress at that moment, are not the person's.
     */
    private static final String LAST_CHANGE = """
            select max(at) from (
              select max(t.updated_at) as at from task_items t
               where t.user_id = ? and (t.repeat_rule_id is null or t.updated_at <> t.created_at)
              union all
              select max(s.updated_at) from vision_steps s
               where s.user_id = ? and not exists (select 1 from task_items made where made.step_id = s.id
                 and made.repeat_rule_id is not null and made.created_at >= s.updated_at - interval '5' second
                 and made.created_at <= s.updated_at + interval '5' second)
              union all select max(updated_at) from reviews where user_id = ?
              union all select max(updated_at) from daily_entries where user_id = ?
              union all select max(updated_at) from attitude_checkins where user_id = ?) changes
            """;

    private final AppUserRepository users;
    private final UserScope userScope;
    private final ReminderCounts counts;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    @Value("${app.reminders.inactive-after-days:3}")
    private int quietAfterDays;

    /** Today was opened. Written at most every ten minutes, with a plain update that never overwrites other changes. */
    @Transactional
    public void seen() {
        AppUser user = userScope.currentUser();
        Instant now = Instant.now(clock);
        if (user.getLastTodayVisitAt() != null && user.getLastTodayVisitAt().isAfter(now.minus(SEEN_AGAIN)) && !user.isReminderQuiet()) {
            return;
        }
        counts.cameBack(user.getId(), now);
        // FR-87-28: the day after this visit, unless the reminders were not resting.
        LocalDate restart = user.isReminderQuiet() ? LocalDate.ofInstant(now, zone(user)).plusDays(1) : user.getReminderRestartOn();
        users.recordTodayVisit(user.getId(), now, restart);
    }

    /** Whole days since the person was last here, in their own time zone. */
    long days(AppUser user, LocalDate today) {
        Instant last = user.getCreatedAt();
        Timestamp change = jdbc.queryForObject(LAST_CHANGE, Timestamp.class, user.getId(), user.getId(), user.getId(), user.getId(), user.getId());
        if (change != null && change.toInstant().isAfter(last)) {
            last = change.toInstant();
        }
        if (user.getLastTodayVisitAt() != null && user.getLastTodayVisitAt().isAfter(last)) {
            last = user.getLastTodayVisitAt();
        }
        if (user.getRemindersPausedUntil() != null && !user.getRemindersPausedUntil().isAfter(today)) {
            // V118 (FR-118-28): a pause the person chose is no quiet spell, so every kind comes again after it.
            Instant pauseEnd = user.getRemindersPausedUntil().atStartOfDay(zone(user)).toInstant();
            last = pauseEnd.isAfter(last) ? pauseEnd : last;
        }
        return ChronoUnit.DAYS.between(LocalDate.ofInstant(last, zone(user)), today);
    }

    /** Notes whether the reminders rest from today, and answers whether a return message is due. */
    boolean update(AppUser user, LocalDate today) {
        long days = days(user, today);
        boolean quiet = days >= quietAfterDays;
        if (user.isReminderQuiet() && !quiet) {
            // Back through a change somewhere else than Today.
            user.setReminderRestartOn(today.minusDays(days).plusDays(1));
        }
        user.setReminderQuiet(quiet);
        return quiet && Set.of((long) quietAfterDays, 7L, (long) LAST_MESSAGE_DAY).contains(days);
    }

    /** True while the person's own daily reminders rest; a report reminder still goes out (FR-87-29). */
    static boolean resting(AppUser user, LocalDate today) {
        return user.isReminderQuiet() || user.getReminderRestartOn() != null && today.isBefore(user.getReminderRestartOn());
    }

    private static ZoneId zone(AppUser user) {
        return ReminderLinkActions.zone(user);
    }
}
