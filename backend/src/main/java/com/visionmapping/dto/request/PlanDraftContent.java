package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * V11 Phase 2 (PB-FR-01 to PB-FR-03, PB-FR-30): a Build my plan draft for one
 * dream. Items with an existingId stand for goals or steps already in the plan:
 * they are never changed, only given new children. Every other item is new and
 * is saved only when the participant adds the plan (PB-FR-31).
 *
 * Fields may be blank while the participant is still writing; the full rules of
 * the normal create endpoints are applied when the plan is added.
 * requestId and edited (PB-FR-35) say which AI answer an item came from and
 * whether the participant changed it.
 */
public record PlanDraftContent(
        @Size(max = 15) List<@NotNull @Valid DraftGoal> goals,
        // V11 Phase 3 (PB-FR-09): clarifying answers given in this session, used by later suggestions.
        @Size(max = 6) List<@NotNull @Valid PlanClarification> clarifications,
        // V11 Phase 5 (PB-FR-23 to PB-FR-25): helpers to link or add as partners, and risks to add as obstacles.
        @Size(max = 10) List<@NotNull @Valid DraftHelper> helpers,
        @Size(max = 10) List<@NotNull @Valid DraftRisk> risks,
        // V31 v1 (D-31-2 as amended): the Dream Coach saved this dream at stage 2, so Undo after Save my plan archives it too.
        boolean coachCreated,
        // V31 v1 step 2 (DC-FR-22): READY or SKIPPED on the inner blockers stage; empty when not visited.
        @Pattern(regexp = "^(|READY|SKIPPED)$") String innerBlockers,
        // V31 v1 step 3 (DC-FR-48): the review rhythm chosen on the Schedule stage, saved with the plan.
        @Valid ReviewRhythmRequest reviewRhythm,
        // V56 (FR-56-13, Q-56-2): the participant chose Plan anyway on Your dream, so its stage mark is Done (planned anyway).
        boolean dreamPlannedAnyway,
        // V57 (FR-57-14): the day the participant last chose Continue on the Inner blockers step, for the fast path.
        @Pattern(regexp = "^(|\\d{4}-\\d{2}-\\d{2})$") String innerLookedOn,
        // V58 (FR-58-12): the participant's own answer to "If all goals are done, will the dream be true?", never a gate.
        @Pattern(regexp = "^(|YES|NOT_YET)$") String goalsCover,
        // V58 (FR-58-12): what is still missing, kept for later goal suggestions.
        @Size(max = 300) String coverageNote) {

    /** Before V58: no coverage answer. */
    @SuppressWarnings("java:S107") // one argument per draft field, as the record has
    public PlanDraftContent(List<DraftGoal> goals, List<PlanClarification> clarifications, List<DraftHelper> helpers,
                            List<DraftRisk> risks, boolean coachCreated, String innerBlockers, ReviewRhythmRequest reviewRhythm,
                            boolean dreamPlannedAnyway, String innerLookedOn) {
        this(goals, clarifications, helpers, risks, coachCreated, innerBlockers, reviewRhythm, dreamPlannedAnyway, innerLookedOn, null, null);
    }

    public PlanDraftContent {
        goals = Copies.list(goals);
        clarifications = Copies.list(clarifications);
        helpers = Copies.list(helpers);
        risks = Copies.list(risks);
    }


    /**
     * A helper: partnerId links one of the participant's partners; without it a
     * new partner is added with status To Contact, named name (or the role).
     * linkKey is the draft key of the goal or step it is for.
     */
    public record DraftHelper(
            @Size(max = 40) String key,
            @Size(max = 120) String role,
            PartnerSupportType supportType,
            @Size(max = 180) String name,
            Long partnerId,
            // Shown in the guide only; the link is by partnerId, which is checked as the caller's own on add.
            @Size(max = 180) String partnerName,
            @Size(max = 40) String linkKey,
            Long requestId,
            boolean edited) {
    }

    /** A risk, added as an Open obstacle under linkKey's goal or step; helperKey names the helper who could fix it. */
    public record DraftRisk(
            @Size(max = 40) String key,
            @Size(max = 220) String title,
            @Size(max = 3000) String description,
            ObstacleType obstacleType,
            Severity severity,
            @Size(max = 3000) String solution,
            @Size(max = 40) String linkKey,
            @Size(max = 40) String helperKey,
            boolean fromFears,
            Long requestId,
            boolean edited) {
    }

    public record DraftGoal(
            @Size(max = 40) String key,
            Long existingId,
            @Size(max = 220) String title,
            @Size(max = 3000) String description,
            @Size(max = 3000) String successCriteria,
            LocalDate targetDate,
            Priority priority,
            boolean moonshot,
            Long requestId,
            boolean edited,
            boolean locked,
            @Size(max = 25) List<@NotNull @Valid DraftStep> steps,
            // V31 R-07 (DC-FR-26): an AI-suggested goal counts only once the participant approves it.
            boolean approved,
            // V58 (FR-58-06): the AI's reason for suggesting this goal, shown read-only; never saved to the plan.
            @Size(max = 1000) String reason) {
        public DraftGoal {
            steps = Copies.list(steps);
        }

        /** Before V58: no reason. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftGoal(String key, Long existingId, String title, String description, String successCriteria, LocalDate targetDate,
                         Priority priority, boolean moonshot, Long requestId, boolean edited, boolean locked, List<DraftStep> steps,
                         boolean approved) {
            this(key, existingId, title, description, successCriteria, targetDate, priority, moonshot, requestId, edited, locked, steps,
                    approved, null);
        }
    
    }

    public record DraftStep(
            @Size(max = 40) String key,
            Long existingId,
            @Size(max = 220) String title,
            @Size(max = 3000) String description,
            @Size(max = 160) String owner,
            LocalDate targetDate,
            Priority priority,
            boolean complex,
            @Size(max = 1000) String resources,
            Long requestId,
            boolean edited,
            boolean locked,
            @Size(max = 15) List<@NotNull @Valid DraftTask> tasks,
            // V11 Phase 4 (PB-FR-12): effort, and the key of the step in this goal it starts after.
            @DecimalMin("0.00") @DecimalMax("999.99") BigDecimal estimatedHours,
            @Size(max = 40) String startsAfterKey,
            // V31 R-06 (DC-FR-31, BL-FR-18): the kind of gap the resources text describes.
            @Pattern(regexp = VisionStepRequest.GAP_KIND_PATTERN) String gapKind,
            // V53 (FR-53-08): the participant approved this suggested step as it is (R-07, confirmed by you).
            boolean approved) {
        public DraftStep {
            tasks = Copies.list(tasks);
        }

        /** The step as saved before V53, not yet approved. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftStep(String key, Long existingId, String title, String description, String owner, LocalDate targetDate,
                         Priority priority, boolean complex, String resources, Long requestId, boolean edited, boolean locked,
                         List<DraftTask> tasks, BigDecimal estimatedHours, String startsAfterKey, String gapKind) {
            this(key, existingId, title, description, owner, targetDate, priority, complex, resources, requestId, edited, locked,
                    tasks, estimatedHours, startsAfterKey, gapKind, false);
        }
    
    }

    public record DraftTask(
            @Size(max = 40) String key,
            @Size(max = 220) String title,
            @Size(max = 160) String owner,
            LocalDate dueDate,
            Priority priority,
            @DecimalMin("0.00") @DecimalMax("999.99") BigDecimal estimatedHours,
            // V11 Phase 4 (PB-FR-14, PB-FR-35): the AI answer a task came from, and whether it was changed.
            Long requestId,
            boolean edited,
            boolean locked,
            // V31 R-03, R-05 (DC-FR-37, DC-FR-38): the task's status (empty means Not started) and, when Blocked, why.
            WorkStatus status,
            @Size(max = 2000) String blockerReason,
            // V53 (FR-53-08): the participant approved this suggested task as it is (R-07).
            boolean approved) {

        /** The task as saved before V53, not yet approved. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftTask(String key, String title, String owner, LocalDate dueDate, Priority priority, BigDecimal estimatedHours,
                         Long requestId, boolean edited, boolean locked, WorkStatus status, String blockerReason) {
            this(key, title, owner, dueDate, priority, estimatedHours, requestId, edited, locked, status, blockerReason, false);
        }

        /** Empty means Not started, the status a new task is saved with. */
        public WorkStatus statusOrDefault() {
            return status == null ? WorkStatus.NOT_STARTED : status;
        }
    }
}
