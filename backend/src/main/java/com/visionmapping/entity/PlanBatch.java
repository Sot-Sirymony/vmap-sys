package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V90 (FR-90-07 to FR-90-28): many changes to one person's plan, approved once
 * and saved in the background. Rows are deleted 90 days after the batch ends.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "plan_batches")
public class PlanBatch extends BaseAuditableEntity {

    public enum Source { ASSISTANT, CONNECTOR }

    /** PLANNED waits for approval; QUEUED and RUNNING are being saved; the rest have ended. */
    public enum State {
        PLANNED, QUEUED, RUNNING, DONE, PARTLY_DONE, CANCELLED, EXPIRED;

        public boolean active() {
            return this == QUEUED || this == RUNNING;
        }

        public boolean ended() {
            return this != PLANNED && !active();
        }
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The random id the app and Claude see, and the batch id of every change it makes. */
    @Column(name = "batch_key", nullable = false, length = 40, updatable = false)
    private String batchKey;

    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Source source;

    /** The connection a connector batch belongs to, like a preview (NFR-90-04). */
    @Column(name = "grant_id")
    private Long grantId;

    @Column(name = "request_id", length = 80)
    private String requestId;

    @Column(name = "conversation_id")
    private Long conversationId;

    @Column(name = "message_id")
    private Long messageId;

    /** Counts only, such as "Add 1 dream and 4 goals". */
    @Column(nullable = false, length = 300)
    private String title;

    @Column(nullable = false, length = 5)
    private String language;

    /** The page the assistant was opened on, whose rules also hold when an item runs. */
    @Column(length = 30)
    private String page;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private State state;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "approved_at")
    private Instant approvedAt;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    @Column(name = "told_at")
    private Instant toldAt;

    @Column(name = "summary_message_id")
    private Long summaryMessageId;

    /** 1 after the approval, one more after each Retry failed. */
    @Column(nullable = false)
    private int runs;

    @Column(name = "watched_at")
    private Instant watchedAt;

    @Column(name = "undone_at")
    private Instant undoneAt;
}
