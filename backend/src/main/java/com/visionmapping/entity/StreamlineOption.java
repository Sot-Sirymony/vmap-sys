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

/** V82 (FR-82-05): a new answer built from the checked facts, with an optional small test in the plan. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "streamline_options")
public class StreamlineOption extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "review_id", nullable = false)
    private StreamlineReview review;

    @Column(nullable = false, length = 300)
    private String text;

    /** "Nobody I know does it this way." */
    @Builder.Default
    @Column(name = "nobody_uses", nullable = false)
    private boolean nobodyUses = false;

    /** FR-82-06: the trial task, or the trial step when a new step was made on the goal. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_task_id")
    private TaskItem testTask;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_step_id")
    private VisionStep testStep;

    @Builder.Default
    @Column(name = "sort_order", nullable = false)
    private int sortOrder = 0;

    @Builder.Default
    @Column(nullable = false)
    private boolean archived = false;
}
