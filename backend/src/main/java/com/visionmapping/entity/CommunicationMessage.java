package com.visionmapping.entity;

import com.visionmapping.entity.enums.CommunicationStatus;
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
import org.jspecify.annotations.Nullable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "communication_messages")
public class CommunicationMessage extends BaseAuditableEntity implements PlanLinked {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_dream_id")
    private Dream relatedDream;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_goal_id")
    private Goal relatedGoal;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_task_id")
    private TaskItem relatedTask;

    @Column(length = 180)
    private String audience;

    @Column(length = 500)
    private String purpose;

    @Column(length = 220)
    private String subject;

    @Column(length = 1000)
    private String hook;

    @Column(length = 2000)
    private String problem;

    @Column(length = 2000)
    private String request;

    @Column(name = "benefit_to_partner", length = 2000)
    private String benefitToPartner;

    @Column(name = "word_picture", length = 2000)
    private String wordPicture;

    @Column(name = "expected_outcome", length = 2000)
    private String expectedOutcome;

    // FR-52.1: four additive persuasion fields, all optional (FR-52.3 — a
    // message using none of them generates exactly as it did before FR-52).
    @Column(name = "objections_and_answers", length = 2000)
    private String objectionsAndAnswers;

    @Column(name = "social_proof", length = 2000)
    private String socialProof;

    @Column(name = "value_comparison", length = 2000)
    private String valueComparison;

    @Column(name = "call_to_action", length = 2000)
    private String callToAction;

    @Column(name = "message_body", length = 6000)
    private String messageBody;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private CommunicationStatus status;

    @Column(name = "follow_up_date")
    private LocalDate followUpDate;

    /** V106 (FR-106-16): the person chose not to be reminded about this message. */
    @Column(name = "no_follow_up", nullable = false)
    private boolean noFollowUp;

    /** V38.12: the obstacle this message was written for, from one of its helpers. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_obstacle_id")
    private Obstacle relatedObstacle;

    /** V38.12: the helper of that obstacle the message asks for help. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_helper_id")
    private Helper relatedHelper;

    /** V66 (D-66-15, GS-FR-22): what they miss if they say no, my proof, and the result. */
    @Column(name = "their_loss", length = 2000)
    private String theirLoss;

    @Column(name = "my_proof", length = 2000)
    private String myProof;

    @Column(name = "result", length = 2000)
    private String result;

    /** V69 (DC-FR-06): if they say yes, what happens next. */
    @Column(name = "next_step", length = 1000)
    private String nextStep;

    @Column(nullable = false)
    private boolean archived;

    /** V48 (FR-48-13): the message this one follows up, if any. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reply_to_message_id")
    private CommunicationMessage replyTo;

    /** V48 (FR-48-03): the day the message first became Sent; cleared when it goes back to Draft. */
    @Column(name = "sent_on")
    private LocalDate sentOn;

    /** V38.10: the task made to act on this message, if any. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "action_task_id")
    @Setter(lombok.AccessLevel.NONE)
    private TaskItem actionTask;

    /** V38.10: the step made to act on this message, if any (a task or a step, not both). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "action_step_id")
    @Setter(lombok.AccessLevel.NONE)
    private VisionStep actionStep;

    /** V38.10: the action status last applied, so a status set by hand stays until the action moves. */
    @Enumerated(EnumType.STRING)
    @Column(name = "action_status_seen", length = 20)
    @Setter(lombok.AccessLevel.NONE)
    private com.visionmapping.entity.enums.WorkStatus actionStatusSeen;

    /** V38.10: links the new task or step acting on this message. */
    public void linkAction(@org.jspecify.annotations.Nullable TaskItem task, @org.jspecify.annotations.Nullable VisionStep step) {
        actionTask = task;
        actionStep = step;
        actionStatusSeen = com.visionmapping.entity.enums.WorkStatus.NOT_STARTED;
    }

    /** V38.10: records the action status just applied. */
    public void noteActionStatus(com.visionmapping.entity.enums.WorkStatus status) {
        actionStatusSeen = status;
    }

    /** V38.10: whether a live (unarchived) task or step is acting on this message. */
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

    /** V106: the day it was written, in the person's own time zone; null before it is saved. */
    @Nullable
    public LocalDate createdDay() {
        if (getCreatedAt() == null) {
            return null;
        }
        java.time.ZoneId server = java.time.ZoneId.systemDefault();
        return LocalDate.ofInstant(getCreatedAt(), user == null ? server : user.zoneOr(server));
    }

    /**
     * V48 (FR-48-03): keeps {@code sentOn} in step with the status, however the status was changed. Runs after
     * the base entity's own callback (JPA calls a superclass's callbacks first), so {@code updatedAt} is set.
     */
    @jakarta.persistence.PrePersist
    @jakarta.persistence.PreUpdate
    void stampSentOn() {
        if (status == CommunicationStatus.DRAFT) {
            sentOn = null;
        } else if (sentOn == null) {
            // The base entity has just stamped this change; its day is the day the message was sent.
            // V111 (FR-111-01): in the person's own time zone.
            java.time.ZoneId server = java.time.ZoneId.systemDefault();
            sentOn = LocalDate.ofInstant(getUpdatedAt(), user == null ? server : user.zoneOr(server));
            // V106 (FR-106-16): a message newly marked sent always has a follow-up date, unless none was wanted.
            if (followUpDate == null && !noFollowUp
                    && (status == CommunicationStatus.SENT || status == CommunicationStatus.FOLLOWED_UP)) {
                followUpDate = sentOn.plusDays(com.visionmapping.service.support.WaitingRequests.FOLLOW_UP_DAYS);
            }
        }
    }
}
