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
import java.time.Instant;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V69 (DC-FR-04, D-69-4, BR-69-3): one chain's action for one week, and when it was done. Earlier weeks are the
 * history; owner only, never shown to a coach or sent to the AI (DC-NFR-02).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "chain_week_actions")
public class ChainWeekAction extends BaseAuditableEntity implements LeadsToTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "chain_key", nullable = false, length = 32)
    private String chainKey;

    @Column(name = "week_start", nullable = false)
    private LocalDate weekStart;

    @Column(name = "action_text", length = 1000)
    private String actionText;

    @Column(name = "done_at")
    private Instant doneAt;

    /** V107 (FR-107-14): the task this entry led to, for its owner only. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id")
    private TaskItem task;
}
