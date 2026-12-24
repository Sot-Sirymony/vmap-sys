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
 * V83 (FR-83-29): one tool the assistant used, or wanted to use, for a person.
 * A change waits as PENDING with its tool input until the person approves or
 * declines it, or it expires after 30 minutes (FR-83-11). Tool results are
 * never kept. Rows are deleted after 90 days.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "assistant_tool_calls")
public class AssistantToolCall extends BaseAuditableEntity {

    public enum Status { RAN, REFUSED, PENDING, APPROVED, DECLINED, EXPIRED,
        /** V90 (FR-90-01): a change that went into the batch of its reply. */
        BATCHED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "conversation_id")
    private Long conversationId;

    /** The assistant reply the call belongs to. */
    @Column(name = "message_id")
    private Long messageId;

    /** The person's message that started the work, for the per-message limits (D-83-7). */
    @Column(name = "root_message_id")
    private Long rootMessageId;

    @Column(nullable = false, length = 40)
    private String tool;

    @Column(name = "tool_group", nullable = false, length = 20)
    private String toolGroup;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Status status;

    /** Which approval pause of the person's message this change waited in: 1 or 2. */
    @Column(name = "pause_number", nullable = false)
    private int pauseNumber;

    /** The plain words on the approval card. */
    @Column(length = 1000)
    private String summary;

    /** The tool input, kept only while the change waits for approval. */
    @Column(name = "pending_input", columnDefinition = "TEXT")
    private String pendingInput;

    /** For a previewed set of changes: the old → new table the person approves, as JSON. */
    @Column(columnDefinition = "TEXT")
    private String preview;

    @Column(name = "decline_reason", length = 300)
    private String declineReason;

    /** The change log entry an approved change made, for Undo. */
    @Column(name = "change_id")
    private Long changeId;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    /** V84 (FR-84-28): CHAT, PAGE (the Assistant opened on a page) or REVIEW (a weekly review). */
    @Builder.Default
    @Column(nullable = false, length = 10)
    private String mode = "CHAT";

    /** V84 (FR-84-28): the page the Assistant was opened on, in PAGE mode. */
    @Column(length = 30)
    private String page;
}
