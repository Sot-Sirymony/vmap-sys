package com.visionmapping.entity;

import com.visionmapping.entity.enums.PlanCommentPlace;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.jspecify.annotations.Nullable;

/** V138 (FR-138-01), V139 (FR-139-01): what a person writes under their own dream, goal or step; exactly one of the three is set. */
@Getter
@NoArgsConstructor
@Entity
@Table(name = "plan_comments")
public class PlanComment extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Nullable
    @Column(name = "dream_id")
    private Long dreamId;

    @Nullable
    @Column(name = "goal_id")
    private Long goalId;

    @Nullable
    @Column(name = "step_id")
    private Long stepId;

    @Column(nullable = false, length = 2000)
    private String body;

    @Setter
    @Column(nullable = false)
    private boolean archived;

    public PlanComment(Long userId, PlanCommentPlace place, Long recordId, String body) {
        this.userId = userId;
        this.dreamId = place == PlanCommentPlace.DREAM ? recordId : null;
        this.goalId = place == PlanCommentPlace.GOAL ? recordId : null;
        this.stepId = place == PlanCommentPlace.STEP ? recordId : null;
        this.body = body;
    }
}
