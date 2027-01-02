package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V140 (FR-140-02): the one row of the YouVersion connection. {@code appKeyEncrypted} holds the app key encrypted
 * with {@code SecretCipher}; it is never sent to the browser, only {@code appKeyLast4}.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "bible_settings")
public class BibleSettings extends BaseAuditableEntity {

    public static final long SINGLE_ROW_ID = 1L;

    @Id
    private Long id;

    @Column(name = "khmer_version_id", nullable = false)
    private int khmerVersionId;

    /** FR-140-06: whether the Daily Log reads Khmer from YouVersion. */
    @Column(name = "use_for_khmer", nullable = false)
    private boolean useForKhmer;

    @Column(name = "app_key_encrypted", length = 1000)
    private String appKeyEncrypted;

    @Column(name = "app_key_last4", length = 4)
    private String appKeyLast4;

    @Column(name = "app_key_updated_at")
    private Instant appKeyUpdatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "app_key_updated_by")
    private AppUser appKeyUpdatedBy;

    @Column(name = "last_test_at")
    private Instant lastTestAt;

    /** Null until the key has been tested once. */
    @Column(name = "last_test_ok")
    private Boolean lastTestOk;

    @Column(name = "last_test_message", length = 300)
    private String lastTestMessage;
}
