package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthMetricsResponses.Metric;
import com.visionmapping.entity.enums.PartnerStage;
import com.visionmapping.entity.enums.PartnerStatus;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

/**
 * V69 (DC-FR-10): the Dream conversion section of Growth metrics. Anonymous figures only, with the same 10-user
 * floor as the others, each read for one calendar month in UTC. Retention (BO-5) is shown once under Shared and
 * the daily planner time is the Wisdom Routine time, so neither is repeated here.
 */
@Component
@RequiredArgsConstructor
class GrowthDreamConversionMetrics {

    static final int QUICK_VISION_DAYS = 7;
    static final int ENGINES_TARGET = 3;
    static final long DROP_FROM_DAYS = 60;
    static final long DROP_TO_DAYS = 120;

    private final JdbcTemplate jdbc;

    List<Metric> metrics(LocalDate first, LocalDate last, Set<Long> activeInMonth) {
        List<Metric> metrics = new ArrayList<>();
        metrics.add(quickVision(first, last));
        metrics.add(focusChainDrop(first, last));
        metrics.add(stepsDone(first, last));
        metrics.add(engines(first, last, activeInMonth));
        metrics.add(visionMapTime(first, last));
        metrics.add(count("backupSwitches", """
                select user_id from vision_steps where path_switched_at >= ? and path_switched_at < ?
                """, Timestamp.from(start(first)), Timestamp.from(start(last.plusDays(1)))));
        metrics.add(count("criticismChangesMade", """
                select user_id from criticism_entries where archived = false and change_made_on between ? and ?
                """, first, last));
        metrics.add(partnersAgreed(first, last));
        metrics.addAll(launchStages());
        return metrics;
    }

    /** BO-1: users who signed up in the month (7+ days before its end) with a dream, goal, step and backup path in 7 days. */
    private Metric quickVision(LocalDate first, LocalDate last) {
        Map<Long, Instant> cohort = signedUp(start(first), start(last.minusDays(QUICK_VISION_DAYS - 1L)));
        List<Map<Long, Instant>> firsts = List.of(firstCreated("select user_id, min(created_at) as made from dreams group by user_id"),
                firstCreated("select user_id, min(created_at) as made from goals group by user_id"),
                firstCreated("select user_id, min(created_at) as made from vision_steps group by user_id"),
                // A backup path has no time of its own; the step it was written on stands for it.
                firstCreated("""
                        select user_id, min(created_at) as made from vision_steps
                         where backup_path is not null and trim(backup_path) <> '' group by user_id
                        """));
        long quick = cohort.entrySet().stream().filter(user -> firsts.stream().allMatch(table -> {
            Instant made = table.get(user.getKey());
            return made != null && made.isBefore(user.getValue().plus(Duration.ofDays(QUICK_VISION_DAYS)));
        })).count();
        return share("quickVision", quick, cohort.size(), 80);
    }

    /**
     * BO-2, BR-05: the average drop (first − latest) of the first Full check's focus chain, for users whose latest
     * Full check in the month came 60 to 120 days after their first.
     */
    private Metric focusChainDrop(LocalDate first, LocalDate last) {
        Map<Long, List<Object[]>> takes = new HashMap<>();
        jdbc.query("select user_id, taken_on, scores, focus_chain from chain_full_checks where taken_on <= ? order by user_id, taken_on, id",
                row -> {
                    takes.computeIfAbsent(row.getLong("user_id"), key -> new ArrayList<>()).add(new Object[] {
                            row.getDate("taken_on").toLocalDate(), row.getString("scores"), row.getString("focus_chain")});
                }, last);
        List<Double> drops = new ArrayList<>();
        for (List<Object[]> userTakes : takes.values()) {
            Object[] firstTake = userTakes.get(0);
            Object[] latest = userTakes.get(userTakes.size() - 1);
            LocalDate firstOn = (LocalDate) firstTake[0];
            LocalDate latestOn = (LocalDate) latest[0];
            long days = ChronoUnit.DAYS.between(firstOn, latestOn);
            if (userTakes.size() < 2 || latestOn.isBefore(first) || days < DROP_FROM_DAYS || days > DROP_TO_DAYS) {
                continue;
            }
            int chain = GrowthAssessmentService.CHAINS.indexOf((String) firstTake[2]);
            drops.add((double) (score(firstTake, chain) - score(latest, chain)));
        }
        boolean tooFew = drops.size() < GrowthMetricsService.MIN_USERS;
        Double value = tooFew ? null : GrowthMetricsService.average(drops);
        return new Metric("focusChainDrop", GrowthMetricsService.round(value), "POINTS", 3.0, false,
                value == null ? null : value >= 3, tooFew, drops.size());
    }

    /** BO-3, BR-06: the average Steps done % over user-weeks starting in the month with at least one step planned. */
    private Metric stepsDone(LocalDate first, LocalDate last) {
        Map<String, int[]> byUserWeek = new HashMap<>();
        Set<Long> users = new HashSet<>();
        jdbc.query("""
                select user_id, planned_week, status from vision_steps
                 where archived = false and planned_week between ? and ?
                """, row -> {
                    long user = row.getLong("user_id");
                    users.add(user);
                    int[] counts = byUserWeek.computeIfAbsent(user + "@" + row.getDate("planned_week"), key -> new int[2]);
                    counts[0]++;
                    counts[1] += "COMPLETED".equals(row.getString("status")) ? 1 : 0;
                }, GrowthMetricsService.firstMonday(first), last);
        List<Double> percents = byUserWeek.values().stream().map(counts -> counts[1] * 100.0 / counts[0]).toList();
        return GrowthMetricsService.percent("stepsDone",
                users.size() < GrowthMetricsService.MIN_USERS ? null : GrowthMetricsService.average(percents), 70, users.size());
    }

    /** BO-4, D-69-8: active users who used 3 or more engines in the month ÷ active users. */
    private Metric engines(LocalDate first, LocalDate last, Set<Long> active) {
        Timestamp from = Timestamp.from(start(first));
        Timestamp to = Timestamp.from(start(last.plusDays(1)));
        Map<Long, Integer> used = new HashMap<>();
        List<Set<Long>> signals = List.of(
                users("select distinct user_id from daily_focus where right_thing = true and finished = true and focus_date between ? and ?",
                        first, last),
                users("select distinct user_id from partners where archived = false and updated_at >= ? and updated_at < ?", from, to),
                users("select distinct user_id from communication_messages where archived = false and created_at >= ? and created_at < ?",
                        from, to),
                users("select distinct user_id from setback_attempts where archived = false and entry_date between ? and ?", first, last),
                users("select distinct user_id from daily_entries where minutes > 0 and entry_date between ? and ?", first, last));
        signals.forEach(signal -> signal.forEach(user -> used.merge(user, 1, Integer::sum)));
        long ignited = active.stream().filter(user -> used.getOrDefault(user, 0) >= ENGINES_TARGET).count();
        return share("engines", ignited, active.size(), 60);
    }

    /** NFR-02: median minutes from a dream being created to its first step being saved, in one sitting only. */
    private Metric visionMapTime(LocalDate first, LocalDate last) {
        List<Double> minutes = new ArrayList<>();
        Set<Long> users = new HashSet<>();
        jdbc.query("""
                select d.user_id, d.created_at as made, min(s.created_at) as first_step from dreams d
                  join goals g on g.dream_id = d.id
                  join vision_steps s on s.goal_id = g.id
                 where d.created_at >= ? and d.created_at < ?
                 group by d.id, d.user_id, d.created_at
                """, row -> {
                    Duration took = Duration.between(row.getTimestamp("made").toInstant(), row.getTimestamp("first_step").toInstant());
                    if (!took.isNegative() && took.compareTo(GrowthMentoringMetrics.ONE_SITTING) < 0) {
                        users.add(row.getLong("user_id"));
                        minutes.add(took.getSeconds() / 60.0);
                    }
                }, Timestamp.from(start(first)), Timestamp.from(start(last.plusDays(1))));
        Double median = users.size() < GrowthMetricsService.MIN_USERS ? null : GrowthMetricsService.median(minutes);
        return new Metric("visionMapTime", GrowthMetricsService.round(median), "MINUTES", 30.0, true,
                median == null ? null : median <= 30, users.size() < GrowthMetricsService.MIN_USERS, users.size());
    }

    /** Secondary: partners that moved into the Agreed stage in the month (V68 stage history). */
    private Metric partnersAgreed(LocalDate first, LocalDate last) {
        Set<Long> users = new HashSet<>();
        int[] moves = new int[1];
        jdbc.query("select user_id, from_status, to_status from partner_status_changes where changed_at >= ? and changed_at < ?",
                row -> {
                    if (PartnerStage.of(PartnerStatus.valueOf(row.getString("to_status"))) == PartnerStage.AGREED
                            && PartnerStage.of(PartnerStatus.valueOf(row.getString("from_status"))) != PartnerStage.AGREED) {
                        users.add(row.getLong("user_id"));
                        moves[0]++;
                    }
                }, Timestamp.from(start(first)), Timestamp.from(start(last.plusDays(1))));
        return counted("partnersAgreed", moves[0], users.size());
    }

    /**
     * Secondary: users per launch stage (BR-07 bands) of their current dream. The stage is read as it stands
     * now; no history of stages is kept.
     */
    private List<Metric> launchStages() {
        Map<Long, int[]> goalsByDream = new HashMap<>();
        Map<Long, Long> dreamOwner = new HashMap<>();
        jdbc.query("""
                select d.id as dream_id, d.user_id, g.id as goal_id,
                       count(s.id) as steps, sum(case when s.status = 'COMPLETED' then 1 else 0 end) as done
                  from dreams d
                  join goals g on g.dream_id = d.id and g.archived = false
                  left join vision_steps s on s.goal_id = g.id and s.archived = false
                 where d.is_current = true and d.archived = false
                 group by d.id, d.user_id, g.id
                """, row -> {
                    long dream = row.getLong("dream_id");
                    dreamOwner.put(dream, row.getLong("user_id"));
                    int[] counts = goalsByDream.computeIfAbsent(dream, key -> new int[2]);
                    counts[0]++;
                    int steps = row.getInt("steps");
                    counts[1] += steps > 0 && row.getInt("done") == steps ? 1 : 0;
                });
        Map<String, Integer> perStage = new HashMap<>();
        goalsByDream.forEach((dream, counts) -> perStage.merge(
                GrowthSummaryService.stageFor(counts[1] * 100 / counts[0]), 1, Integer::sum));
        int base = dreamOwner.size();
        return Arrays.stream(new String[] {"LAUNCH_PAD", "LIFT_OFF", "CLIMB", "NEAR_ORBIT", "ORBIT"})
                .map(stage -> counted("launch" + stage, perStage.getOrDefault(stage, 0), base))
                .toList();
    }

    private Metric count(String key, String sql, Object... args) {
        List<Long> rows = jdbc.queryForList(sql, Long.class, args);
        return counted(key, rows.size(), new HashSet<>(rows).size());
    }

    /** A count with no target; below the floor it reads "Too few users". */
    private static Metric counted(String key, int value, int users) {
        boolean tooFew = users < GrowthMetricsService.MIN_USERS;
        return new Metric(key, tooFew ? null : (double) value, "COUNT", null, false, null, tooFew, users);
    }

    private static Metric share(String key, long hits, int base, double target) {
        return GrowthMetricsService.percent(key, base < GrowthMetricsService.MIN_USERS ? null : hits * 100.0 / base, target, base);
    }

    private static int score(Object[] take, int chain) {
        return Integer.parseInt(((String) take[1]).split(",")[chain]);
    }

    private Set<Long> users(String sql, Object... args) {
        return new HashSet<>(jdbc.queryForList(sql, Long.class, args));
    }

    private Map<Long, Instant> signedUp(Instant from, Instant to) {
        Map<Long, Instant> users = new HashMap<>();
        jdbc.query("select id, created_at from app_users where created_at >= ? and created_at < ?",
                row -> {
                    users.put(row.getLong("id"), row.getTimestamp("created_at").toInstant());
                }, Timestamp.from(from), Timestamp.from(to));
        return users;
    }

    private Map<Long, Instant> firstCreated(String sql) {
        Map<Long, Instant> firsts = new HashMap<>();
        jdbc.query(sql, row -> {
            firsts.put(row.getLong("user_id"), row.getTimestamp("made").toInstant());
        });
        return firsts;
    }

    @Nullable
    private static Instant start(@Nullable LocalDate day) {
        return day == null ? null : day.atStartOfDay(ZoneOffset.UTC).toInstant();
    }
}
