package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V91 (BRD 91.0.0, FR-91-19 to FR-91-21): one saved device (a passkey). Holds
 * only the device's public key and its use counter; never any biometric data
 * (NFR-91-01). See V175__biometric_sign_in.sql.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "user_passkeys")
public class UserPasskey extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    /** The device's credential id, base64url. */
    @Column(name = "credential_id", nullable = false, length = 1400, updatable = false)
    private String credentialId;

    /** The COSE public key, base64url. Useless to a thief: it can only check signatures. */
    @Column(name = "public_key", nullable = false, length = 2000, updatable = false)
    private String publicKey;

    /** FR-91-31: the last use counter the device reported; 0 for devices that do not count. */
    @Column(name = "sign_count", nullable = false)
    private long signCount;

    @Column(name = "uv_initialized", nullable = false)
    private boolean uvInitialized;

    @Column(name = "backup_eligible", nullable = false)
    private boolean backupEligible;

    /** "Saved in your cloud account" (risk table: passkeys copied to Apple or Google). */
    @Column(name = "backed_up", nullable = false)
    private boolean backedUp;

    /** Comma-separated WebAuthn transports, as the browser reported them. */
    @Column(length = 200)
    private String transports;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(name = "last_used_at")
    private Instant lastUsedAt;
}
