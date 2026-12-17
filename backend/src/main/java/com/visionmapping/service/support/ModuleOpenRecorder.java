package com.visionmapping.service.support;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * V68 (D-68-7, BR-68-9): notes the first time a user opens a module, once and
 * never again. Used only for the anonymous session time on Growth metrics;
 * the user never sees a timer. Runs in its own transaction, so reading a
 * module stays a read.
 */
@Component
@RequiredArgsConstructor
public class ModuleOpenRecorder {

    private final JdbcTemplate jdbc;
    private final Clock clock;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordFirstOpen(Long userId, int moduleNumber) {
        Integer known = jdbc.queryForObject("select count(*) from module_opens where user_id = ? and module_number = ?",
                Integer.class, userId, moduleNumber);
        if (known != null && known > 0) {
            return;
        }
        try {
            jdbc.update("insert into module_opens (user_id, module_number, first_opened_at) values (?, ?, ?)",
                    userId, moduleNumber, Timestamp.from(Instant.now(clock)));
        } catch (DataIntegrityViolationException alreadyThere) {
            // Two tabs opened it at once; the first one counts (BR-68-9).
        }
    }
}
