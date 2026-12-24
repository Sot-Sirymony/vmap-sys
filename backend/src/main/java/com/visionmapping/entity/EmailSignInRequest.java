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
 * V93 (BRD V93.0.0): one sign-in email, with a link and a code. Only hashes are
 * kept (NFR-93-01): the SHA-256 of the link secret and of the asking browser's
 * key, and an HMAC of the code. It works once, for one account, for 10 minutes
 * (BR-93-5); a newer request or the use of the other half cancels it (FR-93-24).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "email_sign_in_requests")
public class EmailSignInRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "link_hash", nullable = false, length = 64)
    private String linkHash;

    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    /** FR-93-26, FR-93-27: the browser that asked; only it may use the code. */
    @Column(name = "browser_hash", nullable = false, length = 64)
    private String browserHash;

    /** FR-93-27: wrong codes typed for this email (five at most). */
    @Column(nullable = false)
    private int attempts;

    @Column(name = "remember_me", nullable = false)
    private boolean rememberMe;

    /** FR-93-29: an in-app path only. */
    @Column(name = "return_path", nullable = false, length = 512)
    private String returnPath;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    /** FR-93-35: the first-time question, when one is asked. */
    @Column(name = "question_hash", length = 64)
    private String questionHash;

    @Column(name = "question_expires_at")
    private Instant questionExpiresAt;

    @Column(name = "answered_at")
    private Instant answeredAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** Neither used nor cancelled, and not yet expired. */
    public boolean isOpen(Instant now) {
        return usedAt == null && cancelledAt == null && expiresAt.isAfter(now);
    }
}
