package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.AutomationChoice;
import com.visionmapping.entity.enums.RepeatCadence;
import com.visionmapping.entity.enums.RequirementSource;
import com.visionmapping.entity.enums.SpeedLever;
import com.visionmapping.entity.enums.StreamlineDecision;
import com.visionmapping.entity.enums.StreamlineStageState;
import com.visionmapping.entity.enums.StreamlineStatus;
import com.visionmapping.entity.enums.StreamlineVerdict;
import com.visionmapping.entity.enums.WorkStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import com.visionmapping.util.Copies;

/** V27 (BRD 27): the response bodies of the Streamline review API. */
public final class StreamlineResponses {

    private StreamlineResponses() {
    }

    /**
     * One stage of a review. V46 (FR-46-05, NFR-46-04): handled and total come from
     * the same server rule that decides whether the stage can be finished; left
     * lists the items still to handle, in page order. required is true for stages
     * 1 and 2, whose items must all be handled; in stages 3 to 5 the counts only
     * show how far the user got.
     */
    public record Stage(int number, StreamlineStageState state, String reason, boolean unlocked,
                        int handled, int total, boolean required, List<Long> left) {
        public Stage {
            left = Copies.list(left);
        }
    }

    public record Item(
            Long id,
            String kind,
            Long stepId,
            Long taskId,
            Long parentStepId,
            String code,
            String title,
            WorkStatus status,
            boolean archived,
            BigDecimal estimatedHours,
            String requirementOwner,
            RequirementSource requirementSource,
            Long partnerId,
            String whyNeeded,
            StreamlineVerdict verdict,
            StreamlineDecision decision,
            Long mergeIntoItemId,
            String keepReason,
            boolean simplified,
            String simplifyNote,
            List<SpeedLever> speedLevers,
            AutomationChoice automation,
            Long delegatePartnerId,
            boolean archivedWithParent,
            Instant archivedAt,
            Instant restoredAt,
            BigDecimal cycleTimeDays,
            BigDecimal waitingDays,
            BigDecimal blockedDays,
            boolean repeatCandidate,
            Long repeatRuleId,
            // V32 (D-32-9): how often a REMIND item reminds.
            RepeatCadence remindCadence,
            Integer remindDay,
            // V45 (BR-45-03): the owner is a role or an organisation, not a named person.
            boolean ownerUnnamed,
            // V82 (FR-82-20): the answer was started from a Boil it down belief ("From Boil it down").
            boolean fromGround) {
        public Item {
            speedLevers = Copies.list(speedLevers);
        }

        /** The pre-V82 shape: not from Boil it down. */
        public Item(Long id, String kind, Long stepId, Long taskId, Long parentStepId, String code, String title, WorkStatus status, boolean archived, BigDecimal estimatedHours, String requirementOwner, RequirementSource requirementSource, Long partnerId, String whyNeeded, StreamlineVerdict verdict, StreamlineDecision decision, Long mergeIntoItemId, String keepReason, boolean simplified, String simplifyNote, List<SpeedLever> speedLevers, AutomationChoice automation, Long delegatePartnerId, boolean archivedWithParent, Instant archivedAt, Instant restoredAt, BigDecimal cycleTimeDays, BigDecimal waitingDays, BigDecimal blockedDays, boolean repeatCandidate, Long repeatRuleId, RepeatCadence remindCadence, Integer remindDay, boolean ownerUnnamed) {
            this(id, kind, stepId, taskId, parentStepId, code, title, status, archived, estimatedHours, requirementOwner, requirementSource, partnerId, whyNeeded, verdict, decision, mergeIntoItemId, keepReason, simplified, simplifyNote, speedLevers, automation, delegatePartnerId, archivedWithParent, archivedAt, restoredAt, cycleTimeDays, waitingDays, blockedDays, repeatCandidate, repeatRuleId, remindCadence, remindDay, ownerUnnamed, false);
        }
    }

    /** BRD 27 §2.4. Counts, never percentages (Q-27-7). */
    public record Summary(
            long deleted,
            long kept,
            long merged,
            long addedBack,
            int stepsBefore,
            int stepsAfter,
            int tasksBefore,
            int tasksAfter,
            BigDecimal hoursBefore,
            BigDecimal hoursAfter,
            BigDecimal cycleBefore,
            BigDecimal cycleTarget,
            BigDecimal cycleNow,
            long repeating,
            long reminders,
            long delegated,
            // V45 (BR-45-05, FR-45-09): cut items but fewer than 1 in 10 came back. A hint, not a rule (D-27-5).
            boolean addBackHint) {
    }

    public record Review(
            Long id,
            String code,
            String anchorType,
            Long goalId,
            Long stepId,
            String anchorCode,
            String anchorTitle,
            StreamlineStatus status,
            int currentStage,
            List<Stage> stages,
            BigDecimal baselineCycleDays,
            BigDecimal targetCycleDays,
            BigDecimal currentCycleDays,
            BigDecimal waitingDays,
            BigDecimal blockedDays,
            Instant startedAt,
            Instant completedAt,
            List<Item> items,
            Summary summary,
            // V45 (FR-45-01): where the review was started from; null before V45.
            com.visionmapping.entity.enums.StreamlineOrigin origin,
            // V46 (FR-46-04): open and nothing answered, decided or changed yet, so it can be cancelled.
            boolean cancellable,
            // V46 (FR-46-11, FR-46-19): the owner has finished a review before; tips start closed.
            boolean hasCompletedReview,
            // V82 (FR-82-01): the Boil it down stage; null for a review started before V82.
            Ground ground) {
        public Review {
            stages = Copies.list(stages);
            items = Copies.list(items);
        }

        /** The V46 shape, kept for callers that build a review without Boil it down. */
        @SuppressWarnings("java:S107")
        public Review(Long id, String code, String anchorType, Long goalId, Long stepId, String anchorCode, String anchorTitle,
                      StreamlineStatus status, int currentStage, List<Stage> stages, BigDecimal baselineCycleDays,
                      BigDecimal targetCycleDays, BigDecimal currentCycleDays, BigDecimal waitingDays, BigDecimal blockedDays,
                      Instant startedAt, Instant completedAt, List<Item> items, Summary summary,
                      com.visionmapping.entity.enums.StreamlineOrigin origin, boolean cancellable, boolean hasCompletedReview) {
            this(id, code, anchorType, goalId, stepId, anchorCode, anchorTitle, status, currentStage, stages, baselineCycleDays,
                    targetCycleDays, currentCycleDays, waitingDays, blockedDays, startedAt, completedAt, items, summary, origin,
                    cancellable, hasCompletedReview, null);
        }

        /** The V45 shape, kept for callers that build a review without the V46 fields. */
        @SuppressWarnings("java:S107")
        public Review(Long id, String code, String anchorType, Long goalId, Long stepId, String anchorCode, String anchorTitle,
                      StreamlineStatus status, int currentStage, List<Stage> stages, BigDecimal baselineCycleDays,
                      BigDecimal targetCycleDays, BigDecimal currentCycleDays, BigDecimal waitingDays, BigDecimal blockedDays,
                      Instant startedAt, Instant completedAt, List<Item> items, Summary summary,
                      com.visionmapping.entity.enums.StreamlineOrigin origin) {
            this(id, code, anchorType, goalId, stepId, anchorCode, anchorTitle, status, currentStage, stages, baselineCycleDays,
                    targetCycleDays, currentCycleDays, waitingDays, blockedDays, startedAt, completedAt, items, summary, origin,
                    false, false);
        }
    }

    /**
     * V46 (FR-46-02, FR-46-03): what a review of a goal or step would cover, before
     * it starts. openReviewId is set when one is already open; startable is false
     * (with a reason) when there is nothing to review. minutes is a rough guide
     * (Q-46-2), never a promise.
     */
    public record Preview(
            String anchorType,
            Long anchorId,
            String anchorCode,
            String anchorTitle,
            int steps,
            int tasks,
            BigDecimal estimatedHours,
            int minutes,
            Long openReviewId,
            boolean startable,
            String reason,
            // V82 (FR-82-10): BIG, NEW, STUCK or SMALL (more than one may apply), with a reason for each but SMALL.
            List<String> size,
            List<String> sizeReasons) {
        public Preview {
            size = Copies.list(size);
            sizeReasons = Copies.list(sizeReasons);
        }

        /** The pre-V82 shape. */
        public Preview(String anchorType, Long anchorId, String anchorCode, String anchorTitle, int steps, int tasks,
                       BigDecimal estimatedHours, int minutes, Long openReviewId, boolean startable, String reason) {
            this(anchorType, anchorId, anchorCode, anchorTitle, steps, tasks, estimatedHours, minutes, openReviewId, startable, reason,
                    List.of(), List.of());
        }
    }

    public record ListItem(
            Long id,
            String code,
            String anchorType,
            Long goalId,
            Long stepId,
            String anchorTitle,
            StreamlineStatus status,
            int currentStage,
            Instant startedAt,
            Instant completedAt,
            long deleted,
            long addedBack,
            int stepsBefore,
            int stepsAfter,
            int tasksBefore,
            int tasksAfter,
            com.visionmapping.entity.enums.StreamlineOrigin origin,
            // V46 (FR-46-01): for an open review, items still left in its current stage.
            int stageLeft) {
    }

    /** §6.2: a goal or step worth streamlining, and why. */
    public record Candidate(String anchorType, Long anchorId, String code, String title, String reason, String detail,
                            // V82 (FR-82-12): the size words of the card.
                            List<String> size) {
        public Candidate {
            size = Copies.list(size);
        }

        /** The pre-V82 shape. */
        public Candidate(String anchorType, Long anchorId, String code, String title, String reason, String detail) {
            this(anchorType, anchorId, code, title, reason, detail, List.of());
        }

        public Candidate withSize(List<String> sizes) {
            return new Candidate(anchorType, anchorId, code, title, reason, detail, sizes);
        }
    }

    /** SR-FR-09: a repeating task rule. */
    public record RepeatRule(Long id, Long stepId, Long sourceTaskId, Long lastTaskId, String title, RepeatCadence cadence,
                             LocalDate nextDue, boolean active) {
    }

    /** The status history of one task. */
    public record StatusChange(WorkStatus fromStatus, WorkStatus toStatus, Instant changedAt) {
    }

    /** V32 (D-32-12): a dismissed suggestion. */
    public record DismissalView(String anchorType, Long anchorId, String rule, Instant dismissedAt) {
    }

    /** V32 (D-32-4): the result of a batch; failedAtPosition and error are set when an action failed. */
    public record BatchResult(Long batchId, int applied, int total, Integer failedAtPosition, String error, Review review) {
    }

    /** V32 (SF-FR-07): one change in a batch, for the Recent changes list. */
    public record BatchChange(String code, String action) {
    }

    /** V32 (SF-FR-07): one batch on a stage, newest first. */
    public record BatchView(Long id, int stage, int applied, int total, Integer failedAtPosition, Instant createdAt,
                            Instant undoneAt, boolean canUndo, List<BatchChange> changes) {
        public BatchView {
            changes = Copies.list(changes);
        }
    }

    /** V32 (BR-32-6): an item undo left as it is, because it was changed after the batch. */
    public record UndoSkipped(String code, String reason) {
    }

    /** V32 (D-32-5): the result of undoing a batch. */
    public record UndoResult(int undone, List<UndoSkipped> skipped, Review review) {
        public UndoResult {
            skipped = Copies.list(skipped);
        }
    }

    /**
     * V45 (FR-45-03): what the user's completed reviews achieved. Reviews past their
     * 90-day snapshot use it; the others use today's figures, which can still change
     * (pending). Faster or slower is known only from snapshots. "Estimated hours
     * removed" is never called time saved.
     */
    public record Results(
            int completed,
            int withResult,
            int pending,
            long cut,
            long broughtBack,
            long netRemoved,
            BigDecimal hoursRemoved,
            int faster,
            int slower,
            int same,
            int noData,
            // V82 (FR-82-23): new answers from Boil it down that were tested, and the tests finished.
            long optionsTried,
            long testsFinished) {
        /** The pre-V82 shape. */
        public Results(int completed, int withResult, int pending, long cut, long broughtBack, long netRemoved, BigDecimal hoursRemoved,
                       int faster, int slower, int same, int noData) {
            this(completed, withResult, pending, cut, broughtBack, netRemoved, hoursRemoved, faster, slower, same, noData, 0, 0);
        }
    }

    /**
     * V45 (FR-45-05): one row of the Streamline report. For an origin, count is the
     * reviews started and completed those completed; for a stage, count is the
     * reviews that reached it. Null counts and hidden when fewer than 5 users.
     */
    public record ReportRow(String key, Long users, Long count, Long completed, boolean hidden) {
    }

    /**
     * V45 (FR-45-05, NFR-45-04): the product owner's Streamline report. Counts only:
     * no plan text, codes or people. Totals always show; a breakdown with fewer
     * than 5 users is hidden (R-05).
     */
    public record Report(
            int days,
            long users,
            long started,
            long completed,
            long abandoned,
            List<ReportRow> origins,
            List<ReportRow> stages,
            boolean resultsHidden,
            Long reviewsWithResult,
            Long netRemoved,
            BigDecimal hoursRemoved,
            Long faster,
            Long slower,
            Long noData,
            boolean methodHidden,
            Long itemsQuestioned,
            Long itemsNamed,
            Long reviewsWithHint,
            // V46 (FR-46-20): cancelled reviews are left out of started and abandoned and counted here.
            long cancelled,
            // V46 (FR-46-20): median days from start to finish, and refused "Done" per completed review;
            // null (hidden) when the completed reviews come from fewer than 5 users.
            BigDecimal medianDaysToFinish,
            BigDecimal refusedPerCompleted,
            // V82 (FR-82-26): Boil it down counts; null (hidden) when the reviews that used it come from fewer than 5 users.
            boolean groundHidden,
            Long reviewsWithGround,
            Long beliefsInherited,
            Long testsCreated,
            Long testsFinished) {
        public Report {
            origins = Copies.list(origins);
            stages = Copies.list(stages);
        }
    }

    // ---------- V82: Boil it down (FR-82-01 to FR-82-07) ----------

    /**
     * The Boil it down stage of a review. partsTotal, gap and sharePercent are worked out from the
     * active parts and the usual cost (FR-82-04); missing lists what Done still needs (FR-82-07).
     */
    public record Ground(
            StreamlineStageState state,
            String reason,
            String realGoal,
            BigDecimal usualCost,
            com.visionmapping.entity.enums.CostUnit costUnit,
            List<Belief> beliefs,
            List<Part> parts,
            List<Option> options,
            BigDecimal partsTotal,
            BigDecimal gap,
            Integer sharePercent,
            List<String> missing) {
        // Removed answers are archived and left out; restoring one brings it back (CLAUDE.md: no permanent delete).
        public Ground {
            beliefs = Copies.list(beliefs);
            parts = Copies.list(parts);
            options = Copies.list(options);
            missing = Copies.list(missing);
        }
    }

    public record Belief(Long id, String text, com.visionmapping.entity.enums.BeliefBasis basis, boolean limit,
                         com.visionmapping.entity.enums.LimitSource limitSource, String ownerName, boolean ownerUnnamed,
                         Long itemId, String itemCode) {
    }

    public record Part(Long id, String name, BigDecimal cost) {
    }

    /** testTaskId or testStepId is the trial in the plan; testStatus is its status, for "On one page". */
    public record Option(Long id, String text, boolean nobodyUses, Long testTaskId, Long testStepId, String testCode,
                         WorkStatus testStatus, LocalDate testDueDate) {
    }
}
