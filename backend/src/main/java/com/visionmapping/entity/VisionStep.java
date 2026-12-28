package com.visionmapping.entity;

import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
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
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.jspecify.annotations.Nullable;

/**
 * One stage of work toward a goal (Core Business Rule 3), called VisionStep to
 * avoid confusion with generic "step" names. A complex step should be broken into
 * tasks (Rule 7). Its progress is the average of its tasks (Rule 10), set only
 * through {@link #applyRollup}.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Entity
@Table(name = "vision_steps")
public class VisionStep extends HideableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "goal_id", nullable = false)
    private Goal goal;

    @Column(nullable = false, length = 220)
    private String title;

    @Column(length = 3000)
    private String description;

    // FR-64: who is responsible for this step.
    @Column(nullable = false, length = 160)
    private String owner;

    @Column(name = "sequence_number", nullable = false)
    private Integer sequenceNumber;

    @Column(name = "is_complex", nullable = false)
    private boolean complex;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Priority priority;

    /** V72.1 (FR-72.1-34): when work on the step starts; optional. */
    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "target_date")
    private LocalDate targetDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    @Setter(AccessLevel.NONE)
    private WorkStatus status;

    @Column(name = "progress_percent", nullable = false, precision = 5, scale = 2)
    @Setter(AccessLevel.NONE)
    private BigDecimal progressPercent;

    /**
     * V52 (FR-52-22): when the step became Completed, so Today can list it
     * under "Done today". Cleared when it leaves Completed; empty for steps
     * completed before V52 (A-02).
     */
    @Column(name = "completed_at")
    @Setter(AccessLevel.NONE)
    private Instant completedAt;

    @Column(name = "manual_progress_override", nullable = false)
    private boolean manualProgressOverride;

    /** V38.13: true while the typed progress is used instead of the children's average. */
    @Column(name = "progress_custom", nullable = false)
    @Setter(AccessLevel.NONE)
    private boolean progressCustom;

    /** V66 (GS-FR-06, BR-07): another way to reach the step, the sign to switch, and which path is in use. */
    @Column(name = "backup_path", length = 1000)
    private String backupPath;

    @Column(name = "switch_trigger", length = 500)
    private String switchTrigger;

    /** MAIN or BACKUP; BACKUP only when a backup path exists. */
    @Column(name = "active_path", nullable = false, length = 10)
    @Builder.Default
    private String activePath = "MAIN";

    /** V69 (DC-FR-10): when the step last switched to its backup path, or null. */
    @Column(name = "path_switched_at")
    private java.time.Instant pathSwitchedAt;

    /** V66 (GS-FR-06): the Monday of the week the step is planned for. */
    @Column(name = "planned_week")
    private LocalDate plannedWeek;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private boolean archived;

    /** V29 D-29-1: why it was archived, or null. Set only by archive(reason); restore() clears it. */
    @Column(name = "archive_reason", length = 1000)
    @Setter(AccessLevel.NONE)
    private String archiveReason;

    /** v0.1 FR-05: the resources and people this step needs. */
    @Column(length = 1000)
    private String resources;

    /** V11 (PB-FR-12): estimated effort in hours; optional. */
    @Column(name = "estimated_hours", precision = 6, scale = 2)
    private BigDecimal estimatedHours;

    /** V11 (PB-FR-12): the step of the same goal this one starts after, when order matters; optional. */
    @jakarta.persistence.ManyToOne(fetch = jakarta.persistence.FetchType.LAZY)
    @jakarta.persistence.JoinColumn(name = "starts_after_step_id")
    private VisionStep startsAfter;

    /** AI-FR-11: how often this step was given a new date while overdue. */
    @Builder.Default
    @Column(name = "overdue_reschedules", nullable = false)
    private int overdueReschedules = 0;

    /** V17 BL-FR-18: the kind of gap its resources text describes; optional. */
    @Enumerated(EnumType.STRING)
    @Column(name = "gap_kind", length = 20)
    private ObstacleType gapKind;

    /** V17 BL-FR-19, BL-FR-21: the step whose gap this "find help" step covers. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "covers_step_id")
    private VisionStep coversStep;

    /** V17 BL-FR-20, BL-FR-21: the obstacle this step was made from. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "covers_obstacle_id")
    private Obstacle coversObstacle;

    /** V17 BL-FR-21: the To Contact partner created together with this step. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_partner_id")
    private Partner createdPartner;

    /**
     * A status the participant chose. Rules that need other records (a complex
     * step needs tasks, a goal needs its steps done) are checked by the service.
     */
    public void changeStatus(WorkStatus newStatus, Clock clock) {
        status = Objects.requireNonNull(newStatus, "status");
        stampCompletion(clock);
    }

    /** V103 (FR-103-06): puts back the status and completion time a change replaced. */
    public void putBackStatus(WorkStatus oldStatus, Instant oldCompletedAt) {
        status = Objects.requireNonNull(oldStatus, "status");
        completedAt = oldCompletedAt;
    }

    /** V52: keeps the first completion time while Completed; any other status has none. */
    private void stampCompletion(Clock clock) {
        if (status != WorkStatus.COMPLETED) {
            completedAt = null;
        } else if (completedAt == null) {
            completedAt = Instant.now(Objects.requireNonNull(clock, "clock"));
        }
    }

    /**
     * CLAUDE.md Core Business Rules 10 and 11: progress is the average of the
     * unarchived children, and the step completes once every child is complete.
     */
    /**
     * V38.6: the progress the user typed. V38.13: with children, the typed value
     * becomes a custom progress that the children's average no longer replaces.
     */
    public void typeProgress(BigDecimal percent, boolean hasChildren) {
        progressPercent = Objects.requireNonNull(percent, "percent");
        if (hasChildren) {
            progressCustom = true;
        }
    }

    /** V38.13: back to the progress worked out from the children (the caller recalculates). */
    public void clearCustomProgress() {
        progressCustom = false;
    }

    public void applyRollup(BigDecimal averageProgress, boolean allChildrenComplete, Clock clock) {
        Objects.requireNonNull(averageProgress, "averageProgress");
        if (!progressCustom) {
            progressPercent = averageProgress;
        }
        if (allChildrenComplete) {
            status = WorkStatus.COMPLETED;
            stampCompletion(clock);
        }
    }

    /**
     * V29 D-29-3, BR-29-5: archives with a reason, kept only when this step was
     * not archived yet, so an earlier archive keeps its own reason.
     */
    public void archive(@org.jspecify.annotations.Nullable String reason) {
        archive(reason, null);
    }

    /** V102 (FR-102-01): the same, and marks it as part of what one action archived; an earlier mark stays. */
    public void archive(@org.jspecify.annotations.Nullable String reason, @org.jspecify.annotations.Nullable String group) {
        if (!archived) {
            archiveReason = reason == null || reason.isBlank() ? null : reason.strip();
            joinArchiveGroup(group);
        }
        archive();
    }


    /** Rule 12: hidden, never deleted. Children are archived by ArchiveCascade. */
    public void archive() {
        archived = true;
    }

    public void restore() {
        archived = false;
        archiveReason = null;
        leaveArchiveGroup();
    }

    /** The id of its goal's area, or null while the link is missing. */
    @Nullable
    public Long visionAreaId() {
        return getGoal() == null ? null : getGoal().visionAreaId();
    }

    @Override
    public com.visionmapping.entity.enums.ArchivedKind hideableKind() {
        return com.visionmapping.entity.enums.ArchivedKind.STEP;
    }

    @Override
    public String visibleName() {
        return getTitle();
    }

    @Override
    @org.jspecify.annotations.Nullable
    public HideableEntity visibilityParent() {
        return getGoal();
    }

    /** V112 (FR-112-30): under a paused dream. */
    public boolean isResting() {
        return getGoal().getDream().isResting();
    }
}
