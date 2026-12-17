package com.visionmapping.service.support;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * V69 (D-69-4, AC-69-09): the first time Chain Plans is opened after V69, a chain's saved week action becomes
 * this week's action, once. A chain that already has a weekly row is left alone, so a second open copies nothing.
 * Runs in its own transaction, so reading the plans stays a read.
 */
@Component
@RequiredArgsConstructor
public class ChainWeekActionSeeder {

    private final JdbcTemplate jdbc;
    private final Clock clock;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void seed(Long userId, LocalDate weekStart) {
        Timestamp now = Timestamp.from(Instant.now(clock));
        for (var plan : jdbc.queryForList("""
                select p.chain_key, p.week_action from chain_plans p
                 where p.user_id = ? and p.week_action is not null and trim(p.week_action) <> ''
                   and not exists (select 1 from chain_week_actions a where a.user_id = p.user_id and a.chain_key = p.chain_key)
                """, userId)) {
            // Two tabs opened Chain Plans at once: the first copy stands. ON CONFLICT skips the row without an
            // error; a caught unique violation would leave the PostgreSQL transaction aborted for the next chain.
            jdbc.update("""
                    insert into chain_week_actions (user_id, chain_key, week_start, action_text, created_at, updated_at)
                    values (?, ?, ?, ?, ?, ?)
                    on conflict do nothing
                    """, userId, plan.get("chain_key"), java.sql.Date.valueOf(weekStart),
                    String.valueOf(plan.get("week_action")).trim(), now, now);
        }
    }
}
