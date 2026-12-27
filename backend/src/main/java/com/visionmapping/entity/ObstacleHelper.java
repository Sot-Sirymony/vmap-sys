package com.visionmapping.entity;

import com.visionmapping.entity.enums.HelpStatus;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V38 (D-38-3): one helper on one obstacle, with how far that help has got. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "obstacle_helpers")
public class ObstacleHelper extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "obstacle_id", nullable = false)
    private Obstacle obstacle;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "helper_id", nullable = false)
    private Helper helper;

    @Enumerated(EnumType.STRING)
    @Column(name = "help_status", nullable = false, length = 20)
    private HelpStatus helpStatus;

    @Column(length = 500)
    private String note;

    /** V48 (FR-48-13): the day the help status became Asked; cleared when it moves on. */
    @Column(name = "asked_on")
    private java.time.LocalDate askedOn;

    /** V106 (FR-106-04): the date chosen with "Not now" for a request that has no message. */
    @Column(name = "follow_up_date")
    private java.time.LocalDate followUpDate;

    /** V38.9: the task made to act on this help, if any. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "action_task_id")
    private TaskItem actionTask;

    /** V38.9: the step made to act on this help, if any (a link has a task or a step, not both). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "action_step_id")
    private VisionStep actionStep;

    /** V38.9: the action status last applied to the help status, so a status set by hand stays until the action moves. */
    @Enumerated(EnumType.STRING)
    @Column(name = "action_status_seen", length = 20)
    private com.visionmapping.entity.enums.WorkStatus actionStatusSeen;

    /** V38.9: whether a live (unarchived) task or step is acting on this help. */
    public boolean hasLiveAction() {
        return (actionTask != null && !actionTask.isArchived()) || (actionStep != null && !actionStep.isArchived());
    }

    /**
     * V42 (D-42-3): whether the current action is still open: live (unarchived)
     * and not Completed. A new follow-up can be added only when it is not.
     */
    public boolean hasOpenAction() {
        if (actionTask != null && !actionTask.isArchived()) {
            return actionTask.getStatus() != com.visionmapping.entity.enums.WorkStatus.COMPLETED;
        }
        return actionStep != null && !actionStep.isArchived()
                && actionStep.getStatus() != com.visionmapping.entity.enums.WorkStatus.COMPLETED;
    }

    /**
     * V48 (FR-48-13): keeps {@code askedOn} in step with the help status, however it was changed. Runs after the
     * base entity's own callback (JPA calls a superclass's callbacks first), so {@code updatedAt} is set.
     */
    @jakarta.persistence.PrePersist
    @jakarta.persistence.PreUpdate
    void stampAskedOn() {
        if (helpStatus != HelpStatus.ASKED) {
            askedOn = null;
            followUpDate = null;
        } else if (askedOn == null) {
            // The base entity has just stamped this change; its day is the day the helper was asked.
            askedOn = java.time.LocalDate.ofInstant(getUpdatedAt(), zoneOfOwner());
        }
    }

    /** V111 (FR-111-01): the day is the person's, not the server's. */
    private java.time.ZoneId zoneOfOwner() {
        java.time.ZoneId server = java.time.ZoneId.systemDefault();
        AppUser owner = obstacle == null ? null : obstacle.getUser();
        return owner == null ? server : owner.zoneOr(server);
    }
}
