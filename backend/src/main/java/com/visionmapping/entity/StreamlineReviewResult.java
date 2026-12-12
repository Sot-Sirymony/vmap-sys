package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V45 (BRD 45 BR-45-02, FR-45-02): what a completed Streamline review achieved,
 * fixed 90 days after it was completed. Counts and numbers only, no names.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "streamline_review_results")
public class StreamlineReviewResult extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "review_id", nullable = false, unique = true)
    private StreamlineReview review;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "snapshot_date", nullable = false)
    private LocalDate snapshotDate;

    /** Items deleted or merged in the review. */
    @Column(name = "cut_count", nullable = false)
    private int cutCount;

    /** Of those, items restored within 90 days (D-27-5). */
    @Column(name = "brought_back_count", nullable = false)
    private int broughtBackCount;

    /** Estimated hours before the review minus estimated hours at the snapshot; never "time saved" (FR-45-03). */
    @Column(name = "hours_removed", nullable = false, precision = 10, scale = 2)
    private BigDecimal hoursRemoved;

    @Column(name = "baseline_cycle_days", precision = 10, scale = 1)
    private BigDecimal baselineCycleDays;

    /** Median days, start to done, of the scope's tasks finished after the review; null with fewer than 3 (D-27-7). */
    @Column(name = "actual_cycle_days", precision = 10, scale = 1)
    private BigDecimal actualCycleDays;

    /** Tasks in scope finished after the review with a start and a completed time. */
    @Column(name = "finished_tasks", nullable = false)
    private int finishedTasks;

    /** Active repeat rules and Remind me items from the review on the snapshot date. */
    @Column(name = "active_automations", nullable = false)
    private int activeAutomations;

    /** FR-45-03: faster, slower, or not enough data to say. */
    public String outcome() {
        if (baselineCycleDays == null || actualCycleDays == null) {
            return "NO_DATA";
        }
        return actualCycleDays.compareTo(baselineCycleDays) < 0 ? "FASTER"
                : actualCycleDays.compareTo(baselineCycleDays) > 0 ? "SLOWER" : "SAME";
    }
}
