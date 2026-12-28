package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthMetricsResponses.ReminderWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * V87 (FR-87-32, AC-87-15): the Reminders section of Growth metrics, for each
 * week that starts in the month and each channel. A figure that fewer than 10
 * people make up is withheld, zero included, so it says nothing about anybody.
 */
@Component
@RequiredArgsConstructor
class GrowthReminderMetrics {

    private static final String WEEK_SQL = """
            select channel,
                   sum(case when state = 'SENT' then 1 else 0 end) as sent,
                   count(distinct case when state = 'SENT' then user_id end) as sent_people,
                   sum(actions_used) as used,
                   count(distinct case when actions_used > 0 then user_id end) as used_people,
                   count(distinct case when returned_at is not null then user_id end) as back_people,
                   count(distinct case when kind = 'TURNED_OFF' then user_id end) as off_people,
                   count(distinct case when kind = 'LESS' then user_id end) as less_people,
                   count(distinct case when kind = 'PAUSED' then user_id end) as paused_people
              from reminder_sends where reminder_day between ? and ?
             group by channel order by channel
            """;

    private final JdbcTemplate jdbc;

    List<ReminderWeek> weeks(LocalDate first, LocalDate last) {
        List<ReminderWeek> weeks = new ArrayList<>();
        for (LocalDate week = GrowthMetricsService.firstMonday(first); !week.isAfter(last); week = week.plusWeeks(1)) {
            LocalDate start = week;
            weeks.addAll(jdbc.query(WEEK_SQL, (row, index) -> new ReminderWeek(start, row.getString("channel"),
                    figure(row.getInt("sent"), row.getInt("sent_people")), figure(row.getInt("used"), row.getInt("used_people")),
                    figure(row.getInt("back_people"), row.getInt("back_people")), figure(row.getInt("off_people"), row.getInt("off_people")),
                    figure(row.getInt("less_people"), row.getInt("less_people")), figure(row.getInt("paused_people"), row.getInt("paused_people"))),
                    start, start.plusDays(6)));
        }
        return weeks;
    }

    @Nullable
    private static Integer figure(int value, int people) {
        return people < GrowthMetricsService.MIN_USERS ? null : value;
    }
}
