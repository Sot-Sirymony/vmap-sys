package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthMetricsResponses.Metric;
import com.visionmapping.entity.enums.PartnerStage;
import com.visionmapping.entity.enums.PartnerStatus;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * V68 (GM-FR-11, D-68-7, D-68-8): the Mentoring section of Growth metrics.
 * Anonymous figures only, with the same 10-user floor as the Wisdom ones.
 * Every figure is read for one calendar month, in UTC.
 */
@Component
@RequiredArgsConstructor
class GrowthMentoringMetrics {

    static final int TOTAL_MODULES = 15;
    static final int QUICK_START_DAYS = 7;
    static final int PARTNER_DAYS = 90;
    static final Duration ONE_SITTING = Duration.ofHours(24);

    private static final List<String> PLAN_TABLES = List.of("dreams", "goals", "vision_steps", "task_items");

    private final JdbcTemplate jdbc;

    List<Metric> metrics(LocalDate first, LocalDate last, @Nullable LocalDate stageHistorySince) {
        return List.of(quickStart(first, last), pathFinished(last), partnerAgreed(last, stageHistorySince),
                weeklyTasksDone(first, last), sessionTime(first, last), profileImproves(first, last));
    }

    /** BO-1: users who signed up in the month (7+ days before its end) with a dream, goal, step and task within 7 days. */
    private Metric quickStart(LocalDate first, LocalDate last) {
        Map<Long, Instant> cohort = signedUp(start(first), start(last.minusDays(QUICK_START_DAYS - 1L)));
        List<Map<Long, Instant>> firsts = PLAN_TABLES.stream().map(this::firstCreated).toList();
        long quick = cohort.entrySet().stream().filter(user -> firsts.stream().allMatch(table -> {
            Instant made = table.get(user.getKey());
            return made != null && made.isBefore(user.getValue().plus(Duration.ofDays(QUICK_START_DAYS)));
        })).count();
        return share("quickStart", quick, cohort.size(), 80);
    }

    /** BO-2: users who signed up 6 to 7 months before the month's end with all 15 modules done. */
    private Metric pathFinished(LocalDate last) {
        LocalDate end = last.plusDays(1);
        Map<Long, Instant> cohort = signedUp(start(end.minusMonths(7)), start(end.minusMonths(6)));
        Map<Long, Integer> done = new HashMap<>();
        jdbc.query("select user_id, count(distinct module_number) as done from module_completions group by user_id",
                row -> {
                    done.put(row.getLong("user_id"), row.getInt("done"));
                });
        long finished = cohort.keySet().stream().filter(user -> done.getOrDefault(user, 0) >= TOTAL_MODULES).count();
        return share("pathFinished", finished, cohort.size(), 50);
    }

    /**
     * BO-3: users who signed up 90 to 120 days before the month's end, and after stage history began, with a
     * partner reaching the Agreed stage within 90 days of signing up.
     */
    private Metric partnerAgreed(LocalDate last, @Nullable LocalDate since) {
        Instant from = start(last.minusDays(120).plusDays(1));
        if (since != null && start(since).isAfter(from)) {
            from = start(since);
        }
        Instant to = start(last.minusDays(PARTNER_DAYS).plusDays(1));
        Map<Long, Instant> cohort = from.isBefore(to) ? signedUp(from, to) : Map.of();
        Map<Long, Instant> firstAgreed = new HashMap<>();
        jdbc.query("select user_id, to_status, changed_at from partner_status_changes", row -> {
            if (PartnerStage.of(PartnerStatus.valueOf(row.getString("to_status"))) == PartnerStage.AGREED) {
                firstAgreed.merge(row.getLong("user_id"), row.getTimestamp("changed_at").toInstant(),
                        (a, b) -> a.isBefore(b) ? a : b);
            }
        });
        long agreed = cohort.entrySet().stream().filter(user -> {
            Instant at = firstAgreed.get(user.getKey());
            return at != null && at.isBefore(user.getValue().plus(Duration.ofDays(PARTNER_DAYS)));
        }).count();
        return share("partnerAgreed", agreed, cohort.size(), 60);
    }

    /** BO-4: the average Tasks done % over user-weeks starting in the month with at least one task planned (D-68-1). */
    private Metric weeklyTasksDone(LocalDate first, LocalDate last) {
        LocalDate start = GrowthMetricsService.firstMonday(first);
        Map<String, int[]> byUserWeek = new HashMap<>();
        Set<Long> users = new HashSet<>();
        jdbc.query("""
                select user_id, planned_week, due_date, status from task_items
                 where archived = false and ((planned_week between ? and ?) or (planned_week is null and due_date between ? and ?))
                """, row -> {
                    LocalDate planned = row.getDate("planned_week") == null ? null : row.getDate("planned_week").toLocalDate();
                    LocalDate due = row.getDate("due_date") == null ? null : row.getDate("due_date").toLocalDate();
                    LocalDate week = planned != null ? planned : monday(due);
                    if (week == null || week.isBefore(start) || week.isAfter(last)) {
                        return;
                    }
                    long user = row.getLong("user_id");
                    users.add(user);
                    int[] counts = byUserWeek.computeIfAbsent(user + "@" + week, key -> new int[2]);
                    counts[0]++;
                    counts[1] += "COMPLETED".equals(row.getString("status")) ? 1 : 0;
                }, start, last, start, last.plusDays(6));
        List<Double> percents = byUserWeek.values().stream().map(counts -> counts[1] * 100.0 / counts[0]).toList();
        return GrowthMetricsService.percent("weeklyTasksDone",
                users.size() < GrowthMetricsService.MIN_USERS ? null : GrowthMetricsService.average(percents), 70, users.size());
    }

    /** NFR-02, D-68-7: median minutes from first opening a module to ticking its action step, in one sitting. */
    private Metric sessionTime(LocalDate first, LocalDate last) {
        List<Double> minutes = new ArrayList<>();
        Set<Long> users = new HashSet<>();
        jdbc.query("""
                select c.user_id, o.first_opened_at, c.action_done_at from module_completions c
                  join module_opens o on o.user_id = c.user_id and o.module_number = c.module_number
                 where c.action_done_at >= ? and c.action_done_at < ?
                """, row -> {
                    Duration took = Duration.between(row.getTimestamp("first_opened_at").toInstant(),
                            row.getTimestamp("action_done_at").toInstant());
                    if (!took.isNegative() && took.compareTo(ONE_SITTING) < 0) {
                        users.add(row.getLong("user_id"));
                        minutes.add(took.getSeconds() / 60.0);
                    }
                }, Timestamp.from(start(first)), Timestamp.from(start(last.plusDays(1))));
        Double median = users.size() < GrowthMetricsService.MIN_USERS ? null : GrowthMetricsService.median(minutes);
        return new Metric("sessionTime", GrowthMetricsService.round(median), "MINUTES", 20.0, true,
                median == null ? null : median <= 20, users.size() < GrowthMetricsService.MIN_USERS, users.size());
    }

    /** Secondary metric: retakes in the month with a higher total than the take before ÷ retakes in the month. No target. */
    private Metric profileImproves(LocalDate first, LocalDate last) {
        Map<Long, Integer> previous = new HashMap<>();
        Set<Long> users = new HashSet<>();
        int[] counts = new int[2];
        jdbc.query("select user_id, taken_on, total from profile_assessments where taken_on <= ? order by user_id, taken_on, id",
                row -> {
                    long user = row.getLong("user_id");
                    LocalDate takenOn = row.getDate("taken_on").toLocalDate();
                    int total = row.getInt("total");
                    Integer before = previous.put(user, total);
                    if (before != null && !takenOn.isBefore(first)) {
                        users.add(user);
                        counts[0]++;
                        counts[1] += total > before ? 1 : 0;
                    }
                }, last);
        boolean tooFew = users.size() < GrowthMetricsService.MIN_USERS;
        Double value = tooFew || counts[0] == 0 ? null : counts[1] * 100.0 / counts[0];
        return new Metric("profileImproves", GrowthMetricsService.round(value), "PERCENT", null, false, null, tooFew, users.size());
    }

    private Metric share(String key, long hits, int base, double target) {
        return GrowthMetricsService.percent(key, base < GrowthMetricsService.MIN_USERS ? null : hits * 100.0 / base, target, base);
    }

    private Map<Long, Instant> signedUp(Instant from, Instant to) {
        Map<Long, Instant> users = new HashMap<>();
        jdbc.query("select id, created_at from app_users where created_at >= ? and created_at < ?",
                row -> {
                    users.put(row.getLong("id"), row.getTimestamp("created_at").toInstant());
                }, Timestamp.from(from), Timestamp.from(to));
        return users;
    }

    private Map<Long, Instant> firstCreated(String table) {
        Map<Long, Instant> firsts = new HashMap<>();
        jdbc.query("select user_id, min(created_at) as made from " + table + " group by user_id", row -> {
            firsts.put(row.getLong("user_id"), row.getTimestamp("made").toInstant());
        });
        return firsts;
    }

    @Nullable
    private static LocalDate monday(@Nullable LocalDate day) {
        return day == null ? null : day.minusDays(day.getDayOfWeek().getValue() - 1L);
    }

    private static Instant start(LocalDate day) {
        return day.atStartOfDay(ZoneOffset.UTC).toInstant();
    }
}
