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
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V72 (FR-72-07): one connected app for one user, with the scopes the user agreed to. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "oauth_grants")
public class OAuthGrant extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id", nullable = false)
    private OAuthClient client;

    /** Space-separated, as in OAuth. */
    @Column(name = "scopes", nullable = false, length = 200)
    private String scopes;

    @Column(name = "last_used_at")
    private Instant lastUsedAt;

    @Column(name = "refresh_count", nullable = false)
    private int refreshCount;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "revoked_reason", length = 40)
    private String revokedReason;

    public Set<String> scopeSet() {
        return Arrays.stream(scopes.split(" ")).filter(scope -> !scope.isBlank()).collect(Collectors.toUnmodifiableSet());
    }

    /** V73 (FR-73-27): takes one scope away, keeping the rest in their order. */
    public void removeScope(String scope) {
        scopes = Arrays.stream(scopes.split(" ")).filter(each -> !each.isBlank() && !each.equals(scope))
                .collect(Collectors.joining(" "));
    }

    public boolean isActive() {
        return revokedAt == null;
    }
}
