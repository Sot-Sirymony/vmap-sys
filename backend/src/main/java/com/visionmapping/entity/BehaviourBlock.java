package com.visionmapping.entity;

import com.visionmapping.entity.enums.BehaviourResult;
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
 * V92 (FR-92-22, FR-92-25): one block of about 100 key presses as summary
 * numbers, sealed, with its result. Deleted after 14 days (NFR-92-09).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "behaviour_blocks")
public class BehaviourBlock extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profile_id", nullable = false)
    private BehaviourProfile profile;

    @Column(name = "session_id")
    private Long sessionId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String numbers;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BehaviourResult result;

    /** FR-92-29: this block was the third unusual typing block in a row. */
    @Column(nullable = false)
    private boolean warning;

    /** FR-92-30: already folded into the profile. */
    @Column(nullable = false)
    private boolean learned;
}
