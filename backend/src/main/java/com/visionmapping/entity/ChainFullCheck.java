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
 * V66 (D-66-4, GS-FR-24, BR-11): one take of the 18-statement full chain check.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "chain_full_checks")
public class ChainFullCheck extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "taken_on", nullable = false)
    private LocalDate takenOn;

    /** Eighteen answers 1-10, comma separated, three per chain in chain order. */
    @Column(name = "answers", nullable = false, length = 80)
    private String answers;

    /** Six chain scores in chain order, comma separated. */
    @Column(name = "scores", nullable = false, length = 40)
    private String scores;

    @Column(name = "focus_chain", nullable = false, length = 32)
    private String focusChain;
}
