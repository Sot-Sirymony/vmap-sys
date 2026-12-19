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

/** V72 (FR-72-18): one record a connected app added or changed ("via Claude"). Codes only, never content. */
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
}
