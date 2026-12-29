package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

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
        @Size(max = 300) String coverageNote,
        // V76 (FR-76-38): "It's fine as it is": the participant keeps weeks that are too full.
        boolean keepFullWeeks) {

    /** Before V76 Phase 3: no answer about full weeks. */
    @SuppressWarnings("java:S107") // one argument per draft field, as the record has
    public PlanDraftContent(List<DraftGoal> goals, List<PlanClarification> clarifications, List<DraftHelper> helpers,
                            List<DraftRisk> risks, boolean coachCreated, String innerBlockers, ReviewRhythmRequest reviewRhythm,
                            boolean dreamPlannedAnyway, String innerLookedOn, String goalsCover, String coverageNote) {
        this(goals, clarifications, helpers, risks, coachCreated, innerBlockers, reviewRhythm, dreamPlannedAnyway, innerLookedOn,
                goalsCover, coverageNote, false);
    }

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
            @Size(max = 1000) String reason,
            // V76 (FR-76-04): the participant's own answer to "When these steps are done, will the goal be met?", never a gate.
            @Pattern(regexp = "^(|YES|NOT_YET)$") String coverAnswer) {
        public DraftGoal {
            steps = Copies.list(steps);
        }

        /** Before V76: no answer on whether the steps cover the goal. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftGoal(String key, Long existingId, String title, String description, String successCriteria, LocalDate targetDate,
                         Priority priority, boolean moonshot, Long requestId, boolean edited, boolean locked, List<DraftStep> steps,
                         boolean approved, String reason) {
            this(key, existingId, title, description, successCriteria, targetDate, priority, moonshot, requestId, edited, locked, steps,
                    approved, reason, null);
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
            // V76 (FR-76-19): room for two pasted lists of 20 lines.
            @Size(max = MAX_STORED_TASKS) List<@NotNull @Valid DraftTask> tasks,
            // V11 Phase 4 (PB-FR-12): effort, and the key of the step in this goal it starts after.
            @DecimalMin("0.00") @DecimalMax("999.99") BigDecimal estimatedHours,
            @Size(max = 40) String startsAfterKey,
            // V31 R-06 (DC-FR-31, BL-FR-18): the kind of gap the resources text describes.
            @Pattern(regexp = VisionStepRequest.GAP_KIND_PATTERN) String gapKind,
            // V53 (FR-53-08): the participant approved this suggested step as it is (R-07, confirmed by you).
            boolean approved,
            // V76 (FR-76-02): the AI's reason for suggesting this step, shown read-only; never saved to the plan.
            @Size(max = 1000) String reason,
            // V76 (FR-76-05): the answer to "Does this step have everything it needs?"; empty when not answered.
            @Pattern(regexp = "^(|YES|MISSING)$") String needsAnswer,
            // V76 (FR-76-06): what the step needs and does not have yet. The screen offers three; older drafts may hold more.
            @Size(max = MAX_STORED_GAPS) List<@NotNull @Valid DraftGap> gaps,
            // V76 (FR-76-27): the participant's own answer to "When these tasks are done, is the step done?", never a gate.
            @Pattern(regexp = "^(|YES|NOT_YET)$") String coverAnswer,
            // V76 (FR-76-17, D-76-5): a step already in the plan that becomes complex when the plan is added; its only change.
            boolean makeComplex,
            // V134 (FR-134-25): in the dream's currency; empty means not known. It is never sent to AI.
            @DecimalMin("0.00") @Digits(integer = 12, fraction = 2) BigDecimal estimatedCost) {
        public DraftStep {
            tasks = Copies.list(tasks);
            gaps = Copies.list(gaps);
        }

        /** Before V134: no cost. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftStep(String key, Long existingId, String title, String description, String owner, LocalDate targetDate,
                         Priority priority, boolean complex, String resources, Long requestId, boolean edited, boolean locked,
                         List<DraftTask> tasks, BigDecimal estimatedHours, String startsAfterKey, String gapKind, boolean approved,
                         String reason, String needsAnswer, List<DraftGap> gaps, String coverAnswer, boolean makeComplex) {
            this(key, existingId, title, description, owner, targetDate, priority, complex, resources, requestId, edited, locked,
                    tasks, estimatedHours, startsAfterKey, gapKind, approved, reason, needsAnswer, gaps, coverAnswer, makeComplex, null);
        }

        /** V76 Phase 1: no answer on whether the tasks finish the step, and no change to a saved step. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftStep(String key, Long existingId, String title, String description, String owner, LocalDate targetDate,
                         Priority priority, boolean complex, String resources, Long requestId, boolean edited, boolean locked,
                         List<DraftTask> tasks, BigDecimal estimatedHours, String startsAfterKey, String gapKind, boolean approved,
                         String reason, String needsAnswer, List<DraftGap> gaps) {
            this(key, existingId, title, description, owner, targetDate, priority, complex, resources, requestId, edited, locked,
                    tasks, estimatedHours, startsAfterKey, gapKind, approved, reason, needsAnswer, gaps, null, false);
        }

        /** Before V76: no reason, no answer and no gaps. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftStep(String key, Long existingId, String title, String description, String owner, LocalDate targetDate,
                         Priority priority, boolean complex, String resources, Long requestId, boolean edited, boolean locked,
                         List<DraftTask> tasks, BigDecimal estimatedHours, String startsAfterKey, String gapKind, boolean approved) {
            this(key, existingId, title, description, owner, targetDate, priority, complex, resources, requestId, edited, locked,
                    tasks, estimatedHours, startsAfterKey, gapKind, approved, null, null, null);
        }

        /** The gaps that count: those the participant wrote, changed or approved. */
        public List<DraftGap> acceptedGaps() {
            return gaps == null ? List.of() : gaps.stream().filter(DraftGap::accepted).toList();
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

    /** Ten risks and one resources text from a draft saved before V76, with room to spare. */
    static final int MAX_STORED_GAPS = 15;
    static final int MAX_STORED_TASKS = 40;
    /** An obstacle's title. */
    static final int MAX_NOTE = 220;

    /**
     * V76 (FR-76-06): something a step needs and does not have yet. When the
     * plan is added it becomes an Open obstacle on its step. An AI suggestion
     * the participant has not approved is kept in the draft but never added.
     */
    public record DraftGap(
            @Size(max = 40) String key,
            ObstacleType kind,
            @Size(max = MAX_NOTE) String note,
            boolean couldStop,
            @Size(max = 10) List<@NotNull @Valid DraftGapHelper> helpers,
            // FR-76-09: helper ideas from the AI, kept until used or removed.
            @Size(max = 12) List<@NotNull @Valid DraftGapHelper> ideas,
            // FR-76-14: the longer text and first way to handle it, from a risk or an AI suggestion.
            @Size(max = 3000) String description,
            @Size(max = 3000) String solution,
            boolean fromFears,
            Long requestId,
            boolean edited,
            boolean approved) {
        public DraftGap {
            helpers = Copies.list(helpers);
            ideas = Copies.list(ideas);
        }

        public boolean accepted() {
            return requestId == null || edited || approved;
        }

        public boolean hasHelper() {
            return helpers != null && !helpers.isEmpty();
        }
    }

    /**
     * V76 (FR-76-07, FR-76-08): who or what can fill a gap: one of the
     * participant's partners (partnerId), an entry in their Helper library
     * (helperId), or a new one, made only when the plan is added. name is
     * shown in the guide; for a partner or library helper the id decides.
     */
    public record DraftGapHelper(
            @Size(max = 40) String key,
            Long partnerId,
            Long helperId,
            HelperKind kind,
            @Size(max = 180) String name,
            @Size(max = 120) String role,
            @Size(max = 500) @Pattern(regexp = "^$|^https?://\\S+$", message = "Use a web link that starts with http:// or https://.")
            String url,
            @Size(max = 300) String why,
            boolean checkBeforeUse) {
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
            boolean approved,
            // V76 (FR-76-26): the AI's reason for suggesting this task, shown read-only; never saved to the plan.
            @Size(max = 1000) String reason,
            // V76 (FR-76-25): Can't start yet: what is missing. The task is added as Blocked, with this as its obstacle.
            @Valid DraftGap gap,
            // V76 (FR-76-21): the AI named a person, so the participant still says whose task it is.
            boolean confirmOwner,
            // V76 (FR-76-24): the participant answered the "two tasks" hint with "It's one task".
            boolean oneTask) {

        /** Before V76: no reason, no gap and no answers. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftTask(String key, String title, String owner, LocalDate dueDate, Priority priority, BigDecimal estimatedHours,
                         Long requestId, boolean edited, boolean locked, WorkStatus status, String blockerReason, boolean approved) {
            this(key, title, owner, dueDate, priority, estimatedHours, requestId, edited, locked, status, blockerReason, approved,
                    null, null, false, false);
        }

        /** The task as saved before V53, not yet approved. */
        @SuppressWarnings("java:S107") // one argument per draft field, as the record has
        public DraftTask(String key, String title, String owner, LocalDate dueDate, Priority priority, BigDecimal estimatedHours,
                         Long requestId, boolean edited, boolean locked, WorkStatus status, String blockerReason) {
            this(key, title, owner, dueDate, priority, estimatedHours, requestId, edited, locked, status, blockerReason, false);
        }

        /** Empty means Not started, the status a new task is saved with. */
        public WorkStatus statusOrDefault() {
            if (gap != null) {
                return WorkStatus.BLOCKED;
            }
            return status == null ? WorkStatus.NOT_STARTED : status;
        }

        /** V76 (FR-76-25): why it is blocked: what is missing, or the reason of a draft saved before V76. */
        public String reasonIfBlocked() {
            return gap == null ? blockerReason : gap.note();
        }

        /**
         * V76 (BR-76-03): what keeps the task from starting, for its obstacle. A Blocked task of an older draft has
         * only a reason, which becomes a gap of kind Other. Null when the task can start.
         */
        @Nullable
        public DraftGap blockingGap() {
            if (gap != null || status != WorkStatus.BLOCKED || blockerReason == null || blockerReason.isBlank()) {
                return gap;
            }
            String text = blockerReason.trim();
            boolean longText = text.length() > MAX_NOTE;
            return new DraftGap(key, ObstacleType.OTHER, longText ? text.substring(0, MAX_NOTE) : text, true, null, null,
                    longText ? text : null, null, false, null, false, true);
        }
    }
}
