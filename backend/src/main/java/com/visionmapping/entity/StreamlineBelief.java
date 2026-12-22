package com.visionmapping.entity;

import com.visionmapping.entity.enums.BeliefBasis;
import com.visionmapping.entity.enums.LimitSource;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

/** V82 (FR-82-03): one thing the user believes about the reviewed goal or step, and why. Archived, never deleted. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "streamline_beliefs")
public class StreamlineBelief extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "review_id", nullable = false)
    private StreamlineReview review;

    @Column(nullable = false, length = 300)
    private String text;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private BeliefBasis basis;

    @Builder.Default
    @Column(name = "is_limit", nullable = false)
    private boolean limit = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "limit_source", length = 30)
    private LimitSource limitSource;

    /** For a PERSON limit: who set it (V45: a person, not a role). */
    @Column(name = "owner_name", length = 120)
    private String ownerName;

    @Builder.Default
    @Column(name = "owner_unnamed", nullable = false)
    private boolean ownerUnnamed = false;

    /** D-82-7: the item in the same review this belief is about. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_id")
    private StreamlineItem item;

    @Builder.Default
    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Builder.Default
    @Column(nullable = false)
    private boolean archived = false;
}
