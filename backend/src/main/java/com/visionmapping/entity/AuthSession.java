package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

/** V10 (SEC-07-03): one sign-in. See V61__auth_sessions.sql. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "auth_sessions")
public class AuthSession extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "refresh_token_hash", nullable = false, length = 64)
    private String refreshTokenHash;

    @Column(name = "previous_token_hash", length = 64)
    private String previousTokenHash;

    @Column(name = "rotated_at")
    private Instant rotatedAt;

    @Column(name = "remember_me", nullable = false)
    private boolean rememberMe;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "last_used_at", nullable = false)
    private Instant lastUsedAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "revoked_reason", length = 40)
    private String revokedReason;

    /** V20 (D-20-3): until when "Verify it's you" covers the settings group of actions in this session. */
    @Column(name = "verified_until")
    private Instant verifiedUntil;

    /** V24 (D-24-3): how this session was opened; null for sessions from before V24. */
    @Enumerated(EnumType.STRING)
    @Column(name = "sign_in_method", length = 20)
    private com.visionmapping.entity.enums.SignInOrigin signInMethod;

    /** V91 (FR-91-21): the saved device that opened a BIOMETRIC session; null for other methods. */
    @Column(name = "passkey_id")
    private Long passkeyId;

    /** V92 (FR-92-34): when the behaviour check asked this session to verify; empty when it is not waiting. */
    @Column(name = "behaviour_check_required_at")
    private Instant behaviourCheckRequiredAt;

    /** V92 (FR-92-35): the behaviour check does not ask this session again before this time. */
    @Column(name = "behaviour_quiet_until")
    private Instant behaviourQuietUntil;

    /** V92 (FR-92-28, FR-92-30): when the person last verified for the behaviour check in this session. */
    @Column(name = "behaviour_verified_at")
    private Instant behaviourVerifiedAt;

    public boolean isActive(Instant now) {
        return revokedAt == null && expiresAt.isAfter(now);
    }
}
