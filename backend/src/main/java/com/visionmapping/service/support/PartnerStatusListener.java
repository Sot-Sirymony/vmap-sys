package com.visionmapping.service.support;

import com.visionmapping.entity.Partner;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.PostUpdate;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * V68 (GM-FR-07, D-68-3, BR-68-3): writes one partner_status_changes row each
 * time a partner's status is saved with a new value, whichever service changed
 * it (the partner form, the quick status, a contact log, a sent message, a
 * follow-up action or its undo). Other edits write nothing. The row goes
 * through the same connection, so it commits or rolls back with the change.
 *
 * <p>Spring Boot gives Hibernate its bean container, so Hibernate asks Spring
 * for this listener and the collaborators arrive through the constructor.
 */
@Component
public class PartnerStatusListener {

    private final JdbcTemplate jdbc;
    private final Clock clock;

    public PartnerStatusListener(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @PostLoad
    @PostPersist
    void remember(Partner partner) {
        partner.rememberStoredStatus();
    }

    @PostUpdate
    void record(Partner partner) {
        if (partner.getStatusAsStored() != null && partner.getStatus() != null
                && partner.getStatusAsStored() != partner.getStatus()) {
            jdbc.update("insert into partner_status_changes (user_id, partner_id, from_status, to_status, changed_at) values (?, ?, ?, ?, ?)",
                    partner.getUser().getId(), partner.getId(), partner.getStatusAsStored().name(), partner.getStatus().name(),
                    Timestamp.from(Instant.now(clock)));
        }
        partner.rememberStoredStatus();
    }
}
