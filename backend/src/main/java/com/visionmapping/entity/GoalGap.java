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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V66 (GS-FR-20, BR-13): a skill or resource a goal still needs, and where it will come from.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "goal_gaps")
public class GoalGap extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "goal_id", nullable = false)
    private Goal goal;

    /** SKILL or RESOURCE. */
    @Column(name = "gap_type", nullable = false, length = 10)
    private String gapType;

    @Column(name = "description", nullable = false, length = 1000)
    private String description;

    @Column(name = "source", length = 500)
    private String source;

    @Column(name = "archived", nullable = false)
    private boolean archived;

    /** V68 (D-68-4, BR-68-4): the one source, when it is a partner. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    /** V68 (D-68-4, BR-68-4): the one source, when it is a helper. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "helper_id")
    private Helper helper;

    /** V68 (D-68-5): MONEY, TIME, EQUIPMENT, CONTACTS or OTHER, on resource gaps only. */
    @Column(name = "resource_type", length = 20)
    private String resourceType;

    /** V68 (GM-FR-05): when the gap was closed; null while open. */
    @Column(name = "closed_at")
    private java.time.Instant closedAt;

    /** BR-68-8: only an open gap with no source of any type needs one. */
    public boolean sourceNeeded() {
        return closedAt == null && partner == null && helper == null && (source == null || source.isBlank());
    }
}
