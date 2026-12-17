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
 * V67 (GW-FR-11, GW-FR-16, D-67-9, BR-67-8): one month's vision check (It still
 * fits = true, updated = false) and "Focus next month". One row per user and month.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "monthly_checks")
public class MonthlyCheck extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "month_start", nullable = false)
    private LocalDate monthStart;

    @Column(name = "vision_still_fits")
    private Boolean visionStillFits;

    @Column(name = "vision_checked_on")
    private LocalDate visionCheckedOn;

    @Column(name = "next_month_focus", length = 500)
    private String nextMonthFocus;
}
