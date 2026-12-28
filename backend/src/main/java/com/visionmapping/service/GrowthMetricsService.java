package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthMetricsResponses.Metric;
import com.visionmapping.dto.response.GrowthMetricsResponses.Report;
import com.visionmapping.dto.response.GrowthMetricsResponses.Section;
import com.visionmapping.exception.BusinessRuleException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V67 (GW-FR-14, D-67-4, BR-67-4): the Wisdom BRD's objectives as anonymous
 * figures for one calendar month (UTC). A figure whose base is fewer than
 * {@link #MIN_USERS} users is withheld ("Too few users"). Only counts and
 * averages leave this class, never a row about one user.
 *
 * <p>An active user had a successful sign-in, or saved a Daily Log day, in the
 * period (V67 section 5.3).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class GrowthMetricsService {

    public static final int MIN_USERS = 10;
    static final int COMPLETE_DAYS_TARGET = 5;
    static final int WEEKLY_REVIEWS_TARGET = 3;

    private static final String ACTIVE_SQL = """
            select actor_id as user_id from security_events
             where event_type in ('LOGIN_SUCCEEDED', 'GOOGLE_SIGN_IN_SUCCEEDED') and outcome = 'SUCCESS'
               and actor_id is not null and occurred_at >= ? and occurred_at < ?
            union
            select user_id from daily_entries where entry_date between ? and ?
            """;

    /** BR-05: read, a verse of the day, an action and a reflection. */
    private static final String COMPLETE_DAYS_SQL = """
            select d.user_id, d.entry_date, d.routine_seconds from daily_entries d
             where d.entry_date between ? and ? and d.read_done = true and d.applied is not null
               and d.action_text is not null and trim(d.action_text) <> ''
               and exists (select 1 from verses v where v.user_id = d.user_id and v.verse_date = d.entry_date
                           and v.of_the_day = true and v.archived = false)
            """;

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final GrowthMentoringMetrics mentoring;
    private final PartnerStageHistoryService stageHistory;
    private final GrowthReminderMetrics reminders;
    private final GrowthDreamConversionMetrics dreamConversion;

    /** month is YYYY-MM; the last full month when left out. */
    public Report report(@Nullable String requested) {
        YearMonth month = month(requested);
        LocalDate first = month.atDay(1);
        LocalDate last = month.atEndOfMonth();
        Set<Long> activeInMonth = active(first, last);
        List<Metric> wisdom = new ArrayList<>();
        wisdom.add(habit(first, last));
        wisdom.add(rightThings(first, last));
        wisdom.add(reflection(first, last, activeInMonth));
        wisdom.add(routineTime(first, last));
        List<Metric> shared = List.of(retention(last), new Metric("activeUsers", (double) activeInMonth.size(), "COUNT", 0.0,
                false, null, false, activeInMonth.size()));
        LocalDate since = stageHistory.releaseDate();
        return new Report(month.toString(), Instant.now(clock), activeInMonth.size(),
                List.of(new Section("wisdom", wisdom), new Section("mentoring", mentoring.metrics(first, last, since)),
                        new Section("dreamConversion", dreamConversion.metrics(first, last, activeInMonth)),
                        new Section("shared", shared)), since,
                reminders.weeks(first, last));
    }

    /** BO-1: per week starting in the month, active users with 5+ complete days ÷ active users; then the average. */
    private Metric habit(LocalDate first, LocalDate last) {
        List<Double> shares = new ArrayList<>();
        int smallest = Integer.MAX_VALUE;
        for (LocalDate week = firstMonday(first); !week.isAfter(last); week = week.plusWeeks(1)) {
            LocalDate end = week.plusDays(6);
            Set<Long> active = active(week, end);
            smallest = Math.min(smallest, active.size());
            if (active.size() < MIN_USERS) {
                continue;
            }
            Map<Long, Integer> days = new HashMap<>();
            completeDays(week, end).forEach(row -> days.merge(row.userId(), 1, Integer::sum));
            long habit = active.stream().filter(user -> days.getOrDefault(user, 0) >= COMPLETE_DAYS_TARGET).count();
            shares.add(habit * 100.0 / active.size());
        }
        return percent("habit", shares.isEmpty() ? null : average(shares), 70, shares.isEmpty() ? smallestOrZero(smallest) : MIN_USERS);
    }

    /** BO-2: the average Task diligence % over user-weeks with right-thing items (BR-05 of V66). */
    private Metric rightThings(LocalDate first, LocalDate last) {
        LocalDate start = firstMonday(first);
        List<double[]> rows = jdbc.query("""
                select user_id, focus_date, right_thing, finished from daily_focus
                 where focus_date between ? and ? and right_thing = true
                """, (row, index) -> new double[] {row.getLong("user_id"),
                        row.getDate("focus_date").toLocalDate().toEpochDay(), row.getBoolean("finished") ? 1 : 0},
                start, last.plusDays(6));
        Map<String, int[]> byUserWeek = new HashMap<>();
        Set<Long> users = new HashSet<>();
        for (double[] row : rows) {
            LocalDate day = LocalDate.ofEpochDay((long) row[1]);
            LocalDate week = day.minusDays(day.getDayOfWeek().getValue() - 1L);
            if (week.isAfter(last) || week.isBefore(start)) {
                continue;
            }
            users.add((long) row[0]);
            int[] counts = byUserWeek.computeIfAbsent((long) row[0] + "@" + week, key -> new int[2]);
            counts[0]++;
            counts[1] += (int) row[2];
        }
        List<Double> percents = byUserWeek.values().stream().map(counts -> counts[1] * 100.0 / counts[0]).toList();
        return percent("rightThings", users.size() < MIN_USERS ? null : average(percents), 80, users.size());
    }

    /** BO-3: active users with 3+ weekly reviews saved in the month ÷ active users in the month. */
    private Metric reflection(LocalDate first, LocalDate last, Set<Long> active) {
        Map<Long, Integer> reviews = new HashMap<>();
        jdbc.query("""
                select user_id, count(*) as reviews from reviews
                 where review_type = 'WEEKLY' and archived = false and draft = false and review_date >= ? and review_date < ?
                 group by user_id
                """, row -> {
                    reviews.put(row.getLong("user_id"), row.getInt("reviews"));
                }, Timestamp.valueOf(first.atStartOfDay()), Timestamp.valueOf(last.plusDays(1).atStartOfDay()));
        long reflective = active.stream().filter(user -> reviews.getOrDefault(user, 0) >= WEEKLY_REVIEWS_TARGET).count();
        return percent("reflection", active.size() < MIN_USERS ? null : reflective * 100.0 / active.size(), 60, active.size());
    }

    /** BO-5: the median routine minutes per complete day with time recorded. */
    private Metric routineTime(LocalDate first, LocalDate last) {
        List<CompleteDay> days = completeDays(first, last).stream().filter(day -> day.seconds() > 0).toList();
        long users = days.stream().map(CompleteDay::userId).distinct().count();
        Double median = users < MIN_USERS ? null : median(days.stream().map(day -> day.seconds() / 60.0).toList());
        return new Metric("routineTime", round(median), "MINUTES", 10.0, true, median == null ? null : median <= 10,
                users < MIN_USERS, (int) users);
    }

    /**
     * BO-4 (shared with V68 and V69): users who signed up 90 to 120 days before the month's last day and were
     * active in its last 30 days ÷ those users.
     */
    private Metric retention(LocalDate last) {
        Instant from = last.minusDays(120).plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant to = last.minusDays(90).plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        Set<Long> cohort = new HashSet<>(jdbc.queryForList(
                "select id from app_users where created_at >= ? and created_at < ?", Long.class,
                Timestamp.from(from), Timestamp.from(to)));
        Set<Long> active = active(last.minusDays(29), last);
        long retained = cohort.stream().filter(active::contains).count();
        return percent("retention", cohort.size() < MIN_USERS ? null : retained * 100.0 / cohort.size(), 40, cohort.size());
    }

    private Set<Long> active(LocalDate from, LocalDate to) {
        Instant start = from.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant end = to.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        return new HashSet<>(jdbc.queryForList(ACTIVE_SQL, Long.class, Timestamp.from(start), Timestamp.from(end), from, to));
    }

    private List<CompleteDay> completeDays(LocalDate from, LocalDate to) {
        return jdbc.query(COMPLETE_DAYS_SQL, (row, index) -> new CompleteDay(row.getLong("user_id"), row.getInt("routine_seconds")),
                from, to);
    }

    private record CompleteDay(long userId, int seconds) {
    }

    static Metric percent(String key, @Nullable Double value, double target, int base) {
        boolean tooFew = value == null && base < MIN_USERS;
        return new Metric(key, round(value), "PERCENT", target, false, value == null ? null : value >= target, tooFew, base);
    }

    private static int smallestOrZero(int smallest) {
        return smallest == Integer.MAX_VALUE ? 0 : smallest;
    }

    @Nullable
    static Double average(List<Double> values) {
        return values.isEmpty() ? null : values.stream().mapToDouble(Double::doubleValue).average().orElse(0);
    }

    @Nullable
    static Double median(List<Double> values) {
        if (values.isEmpty()) {
            return null;
        }
        List<Double> sorted = values.stream().sorted().toList();
        int middle = sorted.size() / 2;
        return sorted.size() % 2 == 1 ? sorted.get(middle) : (sorted.get(middle - 1) + sorted.get(middle)) / 2;
    }

    @Nullable
    static Double round(@Nullable Double value) {
        return value == null ? null : Math.round(value * 10) / 10.0;
    }

    static LocalDate firstMonday(LocalDate first) {
        int back = (8 - first.getDayOfWeek().getValue()) % 7;
        return first.plusDays(back);
    }

    private YearMonth month(@Nullable String requested) {
        if (requested == null || requested.isBlank()) {
            return YearMonth.now(clock.withZone(ZoneOffset.UTC)).minusMonths(1);
        }
        try {
            return YearMonth.parse(requested);
        } catch (DateTimeParseException invalid) {
            throw new BusinessRuleException("Give the month as YYYY-MM.");
        }
    }
}
