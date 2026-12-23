package com.visionmapping.service.support;

import com.visionmapping.util.Copies;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/** V76 (FR-76-34): the days of the week the user works on their plans; Monday to Friday until they choose. */
public record WorkDays(Set<DayOfWeek> days) {

    private static final Set<DayOfWeek> WEEKDAYS = EnumSet.range(DayOfWeek.MONDAY, DayOfWeek.FRIDAY);

    public WorkDays {
        days = Copies.set(days);
    }

    /** From the stored list, such as MON,WED,FRI. */
    public static WorkDays of(@Nullable String stored) {
        if (stored == null || stored.isBlank()) {
            return new WorkDays(WEEKDAYS);
        }
        List<String> names = Arrays.asList(stored.split(","));
        EnumSet<DayOfWeek> chosen = EnumSet.noneOf(DayOfWeek.class);
        for (DayOfWeek day : DayOfWeek.values()) {
            if (names.contains(code(day))) {
                chosen.add(day);
            }
        }
        return new WorkDays(chosen.isEmpty() ? WEEKDAYS : chosen);
    }

    /** MON to SUN, Monday first. */
    public List<String> codes() {
        return Arrays.stream(DayOfWeek.values()).filter(days::contains).map(WorkDays::code).toList();
    }

    public int perWeek() {
        return days.size();
    }

    public boolean works(LocalDate date) {
        return days.contains(date.getDayOfWeek());
    }

    /** The date itself when it is a working day, else the one before it. */
    public LocalDate onOrBefore(LocalDate date) {
        LocalDate day = date;
        while (!works(day)) {
            day = day.minusDays(1);
        }
        return day;
    }

    /** The date itself when it is a working day, else the next one. */
    public LocalDate onOrAfter(LocalDate date) {
        LocalDate day = date;
        while (!works(day)) {
            day = day.plusDays(1);
        }
        return day;
    }

    private static String code(DayOfWeek day) {
        return day.name().substring(0, 3);
    }
}
