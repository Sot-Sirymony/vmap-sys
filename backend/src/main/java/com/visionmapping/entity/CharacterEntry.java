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
 * V66 (GS-FR-28): a quality practised in a real situation.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "character_entries")
public class CharacterEntry extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "quality", nullable = false, length = 100)
    private String quality;

    @Column(name = "situation", nullable = false, length = 2000)
    private String situation;

    @Column(name = "what_i_did", length = 2000)
    private String whatIDid;

    @Column(name = "result", length = 2000)
    private String result;

    @Column(name = "archived", nullable = false)
    private boolean archived;
}
