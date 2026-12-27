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
 * V66 (GS-FR-23, BR-14): one attempt or setback on a goal, and what it taught.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "setback_attempts")
public class SetbackAttempt extends BaseAuditableEntity implements LeadsToTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "goal_id")
    private Goal goal;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "what_happened", nullable = false, length = 2000)
    private String whatHappened;

    @Column(name = "result", length = 1000)
    private String result;

    @Column(name = "causes", length = 2000)
    private String causes;

    @Column(name = "lesson", length = 2000)
    private String lesson;

    @Column(name = "next_try", length = 1000)
    private String nextTry;

    @Column(name = "status", nullable = false, length = 10)
    @Builder.Default
    private String status = "OPEN";

    @Column(name = "archived", nullable = false)
    private boolean archived;

    /** V107 (FR-107-14): the task this entry led to, for its owner only. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id")
    private TaskItem task;
}
