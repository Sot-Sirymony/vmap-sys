package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
 * V72 (FR-72-18): one record a connected app added or changed ("via Claude").
 * V72.1 (FR-72.1-33): also the before and after values of the fields it set,
 * so the change can be undone for 7 days. Rows are deleted after 90 days.
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "connector_changes")
public class ConnectorChange extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "grant_id")
    private Long grantId;

    @Column(name = "app_name", nullable = false, length = 120)
    private String appName;

    @Column(name = "tool", nullable = false, length = 40)
    private String tool;

    @Column(name = "record_kind", nullable = false, length = 10)
    private String recordKind;

    @Column(name = "record_id", nullable = false)
    private Long recordId;

    @Column(name = "record_code", length = 20)
    private String recordCode;

    @Column(name = "action", nullable = false, length = 20)
    private String action;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;

    /** V72.1 (FR-72.1-33): the fields the change set, as JSON, before it. Never a private field. */
    @Column(name = "before_values", columnDefinition = "TEXT")
    private String beforeValues;

    /** V72.1 (FR-72.1-33): the same fields after the change, as JSON. */
    @Column(name = "after_values", columnDefinition = "TEXT")
    private String afterValues;

    /** V72.1 (FR-72.1-27): the applied preview this change belongs to; undone as a whole. */
    @Column(name = "batch_id", length = 40)
    private String batchId;

    /** V90 (FR-90-17, FR-90-30): the batch item or Claude's request that made the change. */
    @Column(name = "request_id", length = 80)
    private String requestId;

    /** V83 (FR-83-13): the assistant conversation a change came from; null for a connected app. */
    @Column(name = "conversation_id")
    private Long conversationId;

    /** V83 (FR-83-13): the assistant reply that asked for the change. */
    @Column(name = "message_id")
    private Long messageId;

    /** V72.1 (FR-72.1-27): when the change was undone. */
    @Setter
    @Column(name = "undone_at")
    private Instant undoneAt;
}
