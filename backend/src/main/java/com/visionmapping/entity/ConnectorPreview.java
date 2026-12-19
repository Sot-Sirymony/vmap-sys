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
 * V72.1 (FR-72.1-13, FR-72.1-14): a timeline preview from Claude, kept for 30
 * minutes. Nothing in the plan changes until it is applied, once, by the same
 * connection that made it.
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "connector_previews")
public class ConnectorPreview extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "preview_key", nullable = false, unique = true, length = 40)
    private String previewKey;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "grant_id")
    private Long grantId;

    /** The planned changes as JSON, with each item's last-changed time at preview. */
    @Column(name = "changes", nullable = false, columnDefinition = "TEXT")
    private String changes;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Setter
    @Column(name = "applied_at")
    private Instant appliedAt;
}
