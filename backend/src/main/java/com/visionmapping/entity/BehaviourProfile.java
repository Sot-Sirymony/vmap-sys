package com.visionmapping.entity;

import com.visionmapping.entity.enums.BehaviourProfileState;
import com.visionmapping.entity.enums.BehaviourScript;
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
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V92 (FR-92-24, FR-92-25, FR-92-27): a person's usual rhythm for one script
 * on a computer keyboard. {@code numbers} holds only averages and spreads,
 * sealed with SecretCipher; never a letter, key name or position.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "behaviour_profiles")
public class BehaviourProfile extends BaseAuditableEntity {

    /** FR-92-24: computer keyboard is the only device V92 measures. */
    public static final String KEYBOARD = "KEYBOARD";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BehaviourScript script;

    @Column(nullable = false, length = 20)
    private String device;

    @Column(nullable = false)
    private int blocks;

    @Column(nullable = false)
    private int days;

    @Column(name = "last_day")
    private LocalDate lastDay;

    /** Sealed averages and spreads; empty before the first block. */
    @Column(columnDefinition = "TEXT")
    private String numbers;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private BehaviourProfileState state;

    /** FR-92-29: unusual typing blocks in a row. */
    @Column(name = "unusual_streak", nullable = false)
    private int unusualStreak;
}
