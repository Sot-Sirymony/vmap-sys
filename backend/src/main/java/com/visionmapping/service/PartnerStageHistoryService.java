package com.visionmapping.service;

import com.visionmapping.dto.response.WeekPlanResponses.StageChange;
import com.visionmapping.dto.response.WeekPlanResponses.StageHistoryResponse;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.PartnerStage;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.service.support.EntityLookup;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V68 (GM-FR-07, GM-FR-08, D-68-3, BR-68-3): partner status changes shown as
 * stage changes. A change inside one stage (Active to Completed are both
 * Agreed) is kept but never shown or counted.
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PartnerStageHistoryService {

    /** The migration that started the history; its install day is the "since" date. */
    private static final String HISTORY_MIGRATION = "148";

    private final JdbcTemplate jdbc;
    private final EntityLookup lookup;

    /** GM-FR-07: one partner's stage changes, newest first. Another user's partner is "not found". */
    public StageHistoryResponse history(Long partnerId) {
        Partner partner = lookup.partner(partnerId);
        List<StageChange> changes = jdbc.query("""
                select from_status, to_status, changed_at from partner_status_changes
                where partner_id = ? and user_id = ? order by changed_at desc, id desc""",
                (rs, row) -> change(partner.getId(), partner.getName(), rs.getString(1), rs.getString(2), rs.getTimestamp(3)),
                partner.getId(), lookup.userId()).stream().filter(Objects::nonNull).toList();
        return new StageHistoryResponse(changes, releaseDate());
    }

    /** GM-FR-08: the user's stage changes in [from, to), oldest first. */
    public List<StageChange> between(Long userId, Instant from, Instant to) {
        return jdbc.query("""
                select c.partner_id, p.name, c.from_status, c.to_status, c.changed_at
                from partner_status_changes c join partners p on p.id = c.partner_id
                where c.user_id = ? and c.changed_at >= ? and c.changed_at < ? order by c.changed_at, c.id""",
                (rs, row) -> change(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4), rs.getTimestamp(5)),
                userId, Timestamp.from(from), Timestamp.from(to)).stream().filter(Objects::nonNull).toList();
    }

    /** The day stage history began: the V148 install day, or null when it cannot be read. */
    @Nullable
    public LocalDate releaseDate() {
        try {
            List<Timestamp> installed = jdbc.queryForList(
                    "select installed_on from flyway_schema_history where version = ?", Timestamp.class, HISTORY_MIGRATION);
            return installed.isEmpty() || installed.get(0) == null ? null
                    : installed.get(0).toInstant().atZone(ZoneOffset.UTC).toLocalDate();
        } catch (DataAccessException noHistoryTable) {
            return null;
        }
    }

    @Nullable
    private static StageChange change(Long partnerId, String name, String from, String to, Timestamp at) {
        PartnerStage fromStage = PartnerStage.of(PartnerStatus.valueOf(from));
        PartnerStage toStage = PartnerStage.of(PartnerStatus.valueOf(to));
        return fromStage == toStage ? null : new StageChange(partnerId, name, fromStage.name(), toStage.name(), at.toInstant());
    }
}
