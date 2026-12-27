package com.visionmapping.entity;

import com.visionmapping.entity.enums.FollowUpSourceType;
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
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V42 (D-42-1): one task or step made to act on an obstacle, a helper on an
 * obstacle, a partner or a message. The source's own action columns point at
 * its current action; these rows keep every action ever made, so a source can
 * have several over time (D-42-3) and each task or step can say where it came
 * from (D-42-7).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "follow_up_actions")
public class FollowUpAction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 20)
    private FollowUpSourceType sourceType;

    @Column(name = "source_id", nullable = false)
    private Long sourceId;

    /** The obstacle, for a helper on an obstacle; null otherwise. */
    @Column(name = "parent_id")
    private Long parentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id")
    private TaskItem task;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "step_id")
    private VisionStep step;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** V44 (FR-08): the source's status before this action, so Undo can put it back. */
    @Column(name = "previous_status", length = 30)
    private String previousStatus;

    /** V108 (FR-108-03): the line of the review this action was made from; null for other sources. */
    @Column(name = "source_text", length = 500)
    private String sourceText;
}
