package com.visionmapping.service.savedonce;

import com.visionmapping.entity.enums.SavedKind;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * V118 (FR-118-02 to FR-118-06): the save numbers of the last 24 hours. Called inside the transaction that makes the
 * record, so a refused save leaves no row and its number is free again.
 */
@Component
@RequiredArgsConstructor
public class SavedRequests {

    static final Duration REMEMBERED = Duration.ofHours(24);

    /** An earlier save with the same number. {@code recordId} is null only while a mistake left it without a record. */
    public record Saved(SavedKind kind, String bodyHash, @Nullable Long recordId, Instant at) {
    }

    private final JdbcTemplate jdbc;
    private final Clock clock;

    /**
     * True when this number is new for this person. While another request with the same number is being worked on, the
     * unique constraint makes this one wait for it (FR-118-04, NFR-118-01).
     */
    public boolean claim(Long userId, String number, SavedKind kind, String bodyHash) {
        Instant now = Instant.now(clock);
        jdbc.update("delete from saved_requests where user_id = ? and save_number = ? and created_at < ?",
                userId, number, Timestamp.from(now.minus(REMEMBERED)));
        return jdbc.update("insert into saved_requests (user_id, save_number, kind, body_hash, created_at) values (?, ?, ?, ?, ?) "
                + "on conflict do nothing", userId, number, kind.name(), bodyHash, Timestamp.from(now)) == 1;
    }

    public void made(Long userId, String number, Long recordId) {
        jdbc.update("update saved_requests set record_id = ? where user_id = ? and save_number = ?", recordId, userId, number);
    }

    public Saved find(Long userId, String number) {
        return jdbc.queryForObject("select kind, body_hash, record_id, created_at from saved_requests where user_id = ? and save_number = ?",
                (row, index) -> new Saved(SavedKind.valueOf(row.getString("kind")), row.getString("body_hash"),
                        row.getObject("record_id", Long.class), row.getTimestamp("created_at").toInstant()), userId, number);
    }

    @Scheduled(cron = "${app.saved-requests.cleanup-cron:0 35 4 * * *}")
    public void deleteOld() {
        jdbc.update("delete from saved_requests where created_at < ?", Timestamp.from(Instant.now(clock).minus(REMEMBERED)));
    }
}
