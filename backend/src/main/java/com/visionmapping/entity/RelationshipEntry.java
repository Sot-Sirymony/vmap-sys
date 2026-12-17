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
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V66 (GS-FR-29): a conflict or moment with someone, and the four-step checklist.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "relationship_entries")
public class RelationshipEntry extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "person", nullable = false, length = 200)
    private String person;

    @Column(name = "what_happened", nullable = false, length = 2000)
    private String whatHappened;

    @Column(name = "listened_first", nullable = false)
    private boolean listenedFirst;

    @Column(name = "answered_gently", nullable = false)
    private boolean answeredGently;

    @Column(name = "admitted_part", nullable = false)
    private boolean admittedPart;

    @Column(name = "did_good", nullable = false)
    private boolean didGood;

    @Column(name = "status", nullable = false, length = 10)
    @Builder.Default
    private String status = "OPEN";

    @Column(name = "archived", nullable = false)
    private boolean archived;

    /** V67 (GW-FR-08): what came of it, asked once the entry is Resolved. */
    @Column(name = "outcome", length = 2000)
    private String outcome;
}
