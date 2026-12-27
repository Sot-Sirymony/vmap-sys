package com.visionmapping.service.support;

import com.visionmapping.entity.AppUser;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V66 (BR-01, BR-16), V111 (FR-111-01): "today" and "this week" in the time zone
 * of one person, or the server's when they have none. Weeks run Monday to Sunday.
 * Where the person is the one signed in, a {@code personClock} gives the same day.
 */
@Component
@RequiredArgsConstructor
public class GrowthClock {

    private final Clock clock;

    public ZoneId zoneOf(AppUser user) {
        return zone(clock, user);
    }

    public LocalDate today(AppUser user) {
        return today(clock, user);
    }

    /** V111: for a job, or a coach who looks at someone else (FR-111-08). */
    public static ZoneId zone(Clock clock, AppUser user) {
        return Objects.requireNonNull(user.zoneOr(clock.getZone()));
    }

    public static LocalDate today(Clock clock, AppUser user) {
        return LocalDate.now(clock.withZone(zone(clock, user)));
    }

    public static LocalDate weekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /** Whether a zone id is one Java knows. */
    public static boolean isKnownZone(String zone) {
        try {
            ZoneId.of(zone);
            return true;
        } catch (DateTimeException unknown) {
            return false;
        }
    }
}
