package com.visionmapping.service.support;

import com.visionmapping.entity.AppUser;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V66 (BR-01, BR-16): "today" and "this week" in the user's own time zone. The
 * zone is the user's time zone, then the reminder zone, then the server's.
 * Weeks run Monday to Sunday.
 */
@Component
@RequiredArgsConstructor
public class GrowthClock {

    private final Clock clock;

    public ZoneId zoneOf(AppUser user) {
        for (String candidate : new String[] {user.getTimeZone(), user.getReminderTimeZone()}) {
            if (candidate != null && !candidate.isBlank()) {
                try {
                    return ZoneId.of(candidate);
                } catch (DateTimeException unknown) {
                    // Try the next one.
                }
            }
        }
        return clock.getZone();
    }

    public LocalDate today(AppUser user) {
        return LocalDate.now(clock.withZone(zoneOf(user)));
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
