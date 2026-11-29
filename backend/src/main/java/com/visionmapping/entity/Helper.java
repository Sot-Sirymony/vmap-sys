package com.visionmapping.entity;

import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V38 (D-38-1): a person or a resource that can help remove an obstacle. Its
 * category is one of the nine obstacle types; it orders the choices in the
 * obstacle form but never limits which obstacles it may help (D-38-4).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "helpers")
public class Helper extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String code;

    /** V38.2: an optional reference the user chooses, such as U01; blank is allowed. */
    @Column(name = "reference_code", length = 40)
    private String referenceCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ObstacleType category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private HelperKind kind;

    @Column(nullable = false, length = 220)
    private String name;

    @Column(length = 2000)
    private String details;

    @Column(name = "link_url", length = 500)
    private String linkUrl;

    /** D-38-2: only for a person or organization; archiving the partner leaves the helper alone (BR-38-6). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @Column(nullable = false)
    private boolean archived;
}
