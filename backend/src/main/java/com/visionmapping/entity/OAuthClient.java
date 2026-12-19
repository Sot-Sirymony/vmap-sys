package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Arrays;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V72 (FR-72-02): an app that may ask a user to connect, such as Claude. The secret is kept only as a hash. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "oauth_clients")
public class OAuthClient extends BaseAuditableEntity {

    public static final String BY_DCR = "DCR";
    public static final String BY_ADMIN = "ADMIN";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "client_id", nullable = false, unique = true, length = 64)
    private String clientId;

    @Column(name = "client_secret_hash", length = 64)
    private String clientSecretHash;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    /** One address per line. */
    @Column(name = "redirect_uris", nullable = false, columnDefinition = "TEXT")
    private String redirectUris;

    @Column(name = "registered_by", nullable = false, length = 10)
    private String registeredBy;

    @Column(name = "disabled", nullable = false)
    private boolean disabled;

    public List<String> redirectUriList() {
        return Arrays.stream(redirectUris.split("\n")).map(String::trim).filter(uri -> !uri.isEmpty()).toList();
    }

    public boolean isConfidential() {
        return clientSecretHash != null;
    }
}
