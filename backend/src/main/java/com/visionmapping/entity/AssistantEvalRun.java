package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V84 (FR-84-05): one paid run of the assistant's test set. It holds only the
 * model, the counts, the scores and the ids of the failed cases: no plan data.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "assistant_eval_runs")
public class AssistantEvalRun extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String model;

    @Column(name = "ran_at", nullable = false)
    private Instant ranAt;

    @Column(nullable = false)
    private int cases;

    @Column(nullable = false)
    private int passed;

    /** {"groups": {...}, "checks": {...}}: the share of cases passed, 0 to 1. */
    @Column(nullable = false, length = 4000)
    private String scores;

    /** [{"id": "AE-07", "reason": "..."}] */
    @Column(columnDefinition = "TEXT")
    private String failed;

    @Column(name = "run_by")
    private Long runBy;
}
