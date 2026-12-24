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
 * V91 (NFR-91-02): one one-time WebAuthn challenge. Only its SHA-256 is kept,
 * with its purpose and, for adding a device or "Verify it's you", the person,
 * session and action it belongs to. Used once; lives 5 minutes.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "webauthn_challenges")
public class WebAuthnChallenge {

    /** What the challenge may be used for. */
    public enum Purpose { ADD, SIGN_IN, VERIFY }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "challenge_hash", nullable = false, length = 64, updatable = false)
    private String challengeHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, updatable = false)
    private Purpose purpose;

    @Column(name = "user_id", updatable = false)
    private Long userId;

    @Column(name = "session_id", updatable = false)
    private Long sessionId;

    @Column(length = 40, updatable = false)
    private String action;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
