package com.visionmapping.entity;

import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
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
 * A meaningful future outcome under one vision area (CLAUDE.md Core Business
 * Rule 1). Holds the coaching answers (why it matters, what success looks like),
 * the decision-gate checklist and the signed commitment. Status and archive flag
 * change only through {@link #changeStatus}, {@link #archive} and {@link #restore}.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@Entity
@Table(name = "dreams")
public class Dream extends HideableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "vision_area_id", nullable = false)
    private VisionArea visionArea;

    @Column(nullable = false, length = 220)
    private String title;

    @Column(length = 3000)
    private String description;

    @Column(name = "why_important", length = 3000)
    private String whyImportant;

    @Column(name = "success_definition", length = 3000)
    private String successDefinition;

    @Enumerated(EnumType.STRING)
    @Column(name = "dream_type", nullable = false, length = 40)
    private DreamType dreamType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Priority priority;

    // FR-57: an optional intra-area label (BR-46) — a single uppercase
    // letter, never a strict order; ties within a Vision Area are allowed.
    @Column(name = "letter_rank", length = 1)
    private String letterRank;

    /** V72.1 (FR-72.1-34): when work on the dream starts; optional. Not the commitment start date. */
    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "target_date")
    private LocalDate targetDate;

    /**
     * V38.6: the progress the user typed. It counts only while the dream has no
     * active goals; with goals, the dream's progress is the average of theirs.
     */
    @Column(name = "progress_percent", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    @Setter(AccessLevel.NONE)
    private java.math.BigDecimal progressPercent = java.math.BigDecimal.ZERO.setScale(2);

    /** V38.13: true while the typed progress is used instead of the goals' average. */
    @Column(name = "progress_custom", nullable = false)
    @Setter(AccessLevel.NONE)
    private boolean progressCustom;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    @Setter(AccessLevel.NONE)
    private DreamStatus status;

    // FR-31: aspirational metadata only — never touches progress/completion.
    @Column(nullable = false)
    private boolean moonshot;

    @Column(name = "moonshot_vision", length = 3000)
    private String moonshotVision;

    // FR-56: an optional link to an image representing the dream's
    // fulfilled state (BR-45) — a URL, never an upload; no file storage.
    @Column(name = "image_url", length = 2048)
    private String imageUrl;

    // FR-51: BOTTOM_UP (default) requires this dream's targetDate to be no
    // earlier than its latest active goal's targetDate (BR-40).
    // TOP_DOWN_FIXED opts out for a real external hard deadline.
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "schedule_mode", nullable = false, length = 20)
    private ScheduleMode scheduleMode = ScheduleMode.BOTTOM_UP;

    // FR-55.2: Gate A of BR-44 — an eight-item, originally-worded decision
    // checklist. "Answered" means non-null regardless of value; the answers
    // are diagnostic and never scored (FR-55.4).
    @Column(name = "decision_skipped_research")
    private Boolean decisionSkippedResearch;

    @Column(name = "decision_assumed_no_change")
    private Boolean decisionAssumedNoChange;

    @Column(name = "decision_trusted_unverified_claim")
    private Boolean decisionTrustedUnverifiedClaim;

    @Column(name = "decision_judged_by_appearance")
    private Boolean decisionJudgedByAppearance;

    @Column(name = "decision_under_time_pressure")
    private Boolean decisionUnderTimePressure;

    @Column(name = "decision_no_outside_input")
    private Boolean decisionNoOutsideInput;

    @Column(name = "decision_chased_easy_reward")
    private Boolean decisionChasedEasyReward;

    @Column(name = "decision_dismissed_disagreeing_advice")
    private Boolean decisionDismissedDisagreeingAdvice;

    // FR-55.4: set the first time either BR-44 gate clears for this dream;
    // a non-null value means the gate never re-fires.
    @Column(name = "decision_gate_cleared_at")
    private Instant decisionGateClearedAt;

    // FR-69: the dated commitment that launches this dream. The passion
    // statement it rests on is whyImportant, not a second copy of it.
    @Column(name = "commitment_signed_name", length = 160)
    private String commitmentSignedName;

    @Column(name = "commitment_start_date")
    private LocalDate commitmentStartDate;

    @Column(name = "commitment_first_action", length = 1000)
    private String commitmentFirstAction;

    @Column(name = "committed_at")
    private Instant committedAt;

    // Display order among this vision area's dreams, for drag-and-drop
    // reorder on the Dreams page. 0-based; null on legacy rows until the
    // first reorder (or a fresh create) sets it.
    @Column(name = "sort_order")
    private Integer sortOrder;

    /** V66 (D-66-3, BR-06): the one dream the daily and weekly tools read. Kept unique per user by DreamService. */
    @Column(name = "is_current", nullable = false)
    private boolean current;

    /** V134 (D-134-1): the comparison by AI is only for work and study; null until the person was asked. */
    @Column(name = "about_work")
    private Boolean aboutWork;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private boolean archived;

    /** V29 D-29-1: why it was archived, or null. Set only by archive(reason); restore() clears it. */
    @Column(name = "archive_reason", length = 1000)
    @Setter(AccessLevel.NONE)
    private String archiveReason;

    /** V102 (FR-102-07): the status it had when it was archived, or null when that is not known. */
    @Enumerated(EnumType.STRING)
    @Column(name = "status_before_archive", length = 40)
    @Setter(AccessLevel.NONE)
    private DreamStatus statusBeforeArchive;

    /** A status the participant chose. The decision gate is checked by the service. */

    /**
     * V38.6: the progress the user typed. V38.13: with active goals, the typed
     * value becomes a custom progress used instead of the goals' average.
     */
    public void typeProgress(java.math.BigDecimal percent, boolean hasGoals) {
        progressPercent = Objects.requireNonNull(percent, "percent");
        if (hasGoals) {
            progressCustom = true;
        }
    }

    /** V38.13: back to the average of the goals. */
    public void clearCustomProgress() {
        progressCustom = false;
    }

    public void changeStatus(DreamStatus newStatus) {
        status = Objects.requireNonNull(newStatus, "status");
    }

    /**
     * V29 D-29-3, BR-29-5: archives with a reason, kept only when this dream was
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


    /** Rule 12: hidden, never deleted, and marked Archived. Children are archived by ArchiveCascade. */
    public void archive() {
        if (!archived) {
            statusBeforeArchive = status == DreamStatus.ARCHIVED ? null : status;
        }
        status = DreamStatus.ARCHIVED;
        archived = true;
    }

    /**
     * Brings an archived dream back with the status it had before (V102,
     * FR-102-07), or as Paused when that is not known. A status chosen while it
     * was archived stays.
     */
    public void restore() {
        if (!archived) {
            return;
        }
        archived = false;
        archiveReason = null;
        leaveArchiveGroup();
        if (status == DreamStatus.ARCHIVED) {
            status = statusBeforeArchive == null ? DreamStatus.PAUSED : statusBeforeArchive;
        }
        statusBeforeArchive = null;
    }

    /** The id of the vision area it sits in, or null while the link is missing. */
    @Nullable
    public Long visionAreaId() {
        return getVisionArea() == null ? null : getVisionArea().getId();
    }

    @Override
    public com.visionmapping.entity.enums.ArchivedKind hideableKind() {
        return com.visionmapping.entity.enums.ArchivedKind.DREAM;
    }

    @Override
    public String visibleName() {
        return getTitle();
    }

    @Override
    @org.jspecify.annotations.Nullable
    public HideableEntity visibilityParent() {
        return getVisionArea();
    }

    /** V112 (FR-112-30, FR-112-31): a paused dream rests; nothing under it is late or asked for. */
    public boolean isResting() {
        return status == DreamStatus.PAUSED;
    }
}
