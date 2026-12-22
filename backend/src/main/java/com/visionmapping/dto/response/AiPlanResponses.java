package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * V9 Phase 5 (AI-FR-07 to AI-FR-11): what the goal and plan builders return,
 * plus the vision area and dream builders that start a plan.
 * Every item is a suggestion: nothing here is saved until the participant
 * adds it (AI-FR-04, AC-09).
 */
public final class AiPlanResponses {

    private AiPlanResponses() {
    }

    public record VisionAreaSuggestion(String name, String description, String visionStatement, Priority priority, String reason) {
    }

    /** requestId (V11, PB-FR-34): the AI request to rate and report outcomes against. */
    public record VisionAreaSuggestions(List<VisionAreaSuggestion> areas, Long requestId) {
        public VisionAreaSuggestions {
            areas = Copies.list(areas);
        }
    
    }

    public record DreamSuggestion(String title, String description, String whyImportant, String successDefinition,
                                  DreamType dreamType, Priority priority, LocalDate targetDate, boolean moonshot, String reason) {
    }

    public record DreamSuggestions(List<DreamSuggestion> dreams, String clarifyingQuestion, Long requestId) {
        public DreamSuggestions {
            dreams = Copies.list(dreams);
        }
    
    }

    public record GoalSuggestion(String title, String description, String successCriteria, LocalDate targetDate,
                                 Priority priority, boolean moonshot, String reason) {
    }

    public record GoalSuggestions(List<GoalSuggestion> goals, String clarifyingQuestion, Long requestId) {
        public GoalSuggestions {
            goals = Copies.list(goals);
        }
    
    }

    /**
     * V11 (PB-FR-12) adds priority, complex, estimatedHours and startsAfter:
     * the 1-based position in this list of an earlier step this one starts
     * after, or null.
     */
    public record StepSuggestion(String title, String description, String owner, LocalDate targetDate,
                                 String resources, String people, String reason, Priority priority, boolean complex,
                                 java.math.BigDecimal estimatedHours, Integer startsAfter) {
    }

    public record StepSuggestions(List<StepSuggestion> steps, String clarifyingQuestion, Long requestId) {
        public StepSuggestions {
            steps = Copies.list(steps);
        }
    
    }

    /** V11 (PB-FR-14): one suggested task for a complex step. */
    public record TaskSuggestion(String title, String owner, LocalDate dueDate, Priority priority,
                                 java.math.BigDecimal estimatedHours, String reason) {
    }

    public record TaskSuggestions(List<TaskSuggestion> tasks, String clarifyingQuestion, Long requestId) {
        public TaskSuggestions {
            tasks = Copies.list(tasks);
        }
    
    }

    /** V11 (PB-FR-23): one of the participant's own partners who may fit a helper. */
    public record PartnerMatch(Long partnerId, String name, String role, String supportType, String status) {
    }

    /** V11 (PB-FR-23): a kind of helper the plan needs, and the participant's partners who match by role or support type. */
    public record HelperSuggestion(String role, String supportType, String forKey, String reason, List<PartnerMatch> matches) {
        public HelperSuggestion {
            matches = Copies.list(matches);
        }
    
    }

    /**
     * V11 (PB-FR-24 to PB-FR-26): a likely obstacle. helperType and helperLabel
     * are the kind of partner that fits it (CLAUDE.md); fromFears says it came
     * from the participant's fear journal.
     */
    public record RiskSuggestion(String title, String description, String obstacleType, String severity, String solution,
                                 String forKey, String helperType, String helperLabel, boolean fromFears) {
    }

    public record HelpersAndRisks(List<HelperSuggestion> helpers, List<RiskSuggestion> risks,
                                  List<com.visionmapping.dto.response.AiDailyResponses.ResourceIdea> resources, Long requestId) {
        public HelpersAndRisks {
            helpers = Copies.list(helpers);
            risks = Copies.list(risks);
            resources = Copies.list(resources);
        }
    
    }

    /**
     * V11 (PB-FR-28, PB-FR-29): a problem in the Build my plan draft, before it
     * is saved. itemKey and parentKey are draft keys. fixAction says what one
     * click does: SET_OWNER_ME, SET_DATE (to fixValue), GO_TO_STEPS, GO_TO_TASKS,
     * or FIX_WITH_AI for the kinds only Claude finds; null when there is no
     * clear fix.
     */
    /**
     * V31: rule is the BRD 31 rule (R-01 to R-08) and level MUST, SHOULD or INFO.
     * A MUST issue blocks Save my plan; a SHOULD issue needs "I understand"; INFO is advice.
     * V31 v1 step 2 (DC-FR-42): altFixAction and altFixValue are a second fix for a date conflict,
     * MOVE_PARENT_DATE or MOVE_DREAM_DATE, offered only when the parent can move later.
     */
    public record DraftIssue(String kind, String itemType, String itemKey, String parentKey, String itemTitle, String problem,
                             String fix, String fixAction, String fixValue, boolean fromAi, String rule, String level,
                             String altFixAction, String altFixValue) {

        /** An issue with one fix only. */
        public DraftIssue(String kind, String itemType, String itemKey, String parentKey, String itemTitle, String problem,
                          String fix, String fixAction, String fixValue, boolean fromAi, String rule, String level) {
            this(kind, itemType, itemKey, parentKey, itemTitle, problem, fix, fixAction, fixValue, fromAi, rule, level, null, null);
        }
    }

    /** preview (V76, FR-76-43): what Add plan will create and change. */
    public record DraftCheck(List<DraftIssue> issues, boolean aiChecked, Long requestId, PlanAddResponses.AddPreview preview) {
        public DraftCheck {
            issues = Copies.list(issues);
        }
    
    }

    /**
     * V11 (PB-FR-29): Claude's proposed change for one AI issue, applied only
     * when the participant chooses: a clearer title, a new date, or for a gap a
     * new step under the goal.
     */
    public record DraftFix(String itemKey, String kind, String title, LocalDate targetDate, String newStepTitle,
                           String newStepOwner, LocalDate newStepTargetDate, String note, Long requestId) {
    }

    /** V11 (PB-FR-16): hours already planned in one week (Monday start) of the saved plan. */
    public record WeekLoad(LocalDate weekStart, java.math.BigDecimal hours) {
    }

    public record PlanCapacity(java.math.BigDecimal hoursPerWeek, List<WeekLoad> planned, List<String> workDays) {
        public PlanCapacity {
            planned = Copies.list(planned);
            workDays = Copies.list(workDays);
        }
    
    }

    /** kind: MISSING_OWNER, MISSING_DATE, MISSING_RESOURCE, GAP_NEEDS_HELP (V17 BL-FR-22), NO_STEPS, AFTER_GOAL_DATE, OVERDUE, VAGUE_STEP, UNREALISTIC_TIMING, GAP. */
    public record PlanIssue(String kind, String itemType, Long itemId, String itemTitle, String problem, String fix, boolean fromAi) {
    }

    /** aiChecked is false when AI could not run; the rule-based checks still did. requestId is null then. */
    public record PlanCheck(List<PlanIssue> issues, boolean aiChecked, Long requestId) {
        public PlanCheck {
            issues = Copies.list(issues);
        }
    
    }

    public record SlippingStep(Long stepId, String title, Long goalId, String goalTitle, LocalDate targetDate, int overdueReschedules) {
    }

    public record StepRescue(Long stepId, String smallerStep, LocalDate newDate, String helper, String reason) {
    }

    /**
     * V11 (PB-FR-08): the next clarifying question about the dream, or done.
     * field says which dream field the answer belongs in (WHY_IMPORTANT,
     * SUCCESS_DEFINITION, TARGET_DATE), or null, so it can be saved there (PB-FR-10).
     */
    public record ClarifyQuestion(String question, String field, boolean done, Long requestId) {
    }

    /**
     * V56 (FR-56-11, Q-56-8): the dream in one sentence, or none when the
     * sentence added a number the participant never gave (rejected).
     */
    public record DreamRestatement(String sentence, boolean rejected, Long requestId) {
    }

    /** V11 (PB-FR-31): the ids of everything one Add saved, kept by the client for Undo. */
    /**
     * V11 (PB-FR-31): partnerIds and obstacleIds were created and are archived
     * by Undo; linkedPartnerIds are existing partners given a link to a goal or
     * step that had none, which Undo leaves as they are. V76: helperIds are the
     * Helpers it created, archived by Undo too; complexStepIds are saved steps it
     * marked complex, made simple again by Undo.
     */
    public record PlanAddResult(List<Long> goalIds, List<Long> stepIds, List<Long> taskIds, List<Long> partnerIds,
                                List<Long> obstacleIds, List<Long> linkedPartnerIds, List<Long> helperIds,
                                List<Long> complexStepIds) {

        public PlanAddResult {
            goalIds = Copies.list(goalIds);
            stepIds = Copies.list(stepIds);
            taskIds = Copies.list(taskIds);
            partnerIds = Copies.list(partnerIds);
            obstacleIds = Copies.list(obstacleIds);
            linkedPartnerIds = Copies.list(linkedPartnerIds);
            helperIds = Copies.list(helperIds);
            complexStepIds = Copies.list(complexStepIds);
        }


        public PlanAddResult(List<Long> goalIds, List<Long> stepIds) {
            this(goalIds, stepIds, List.of(), List.of(), List.of(), List.of(), List.of(), List.of());
        }
    }

    /** V11 (PB-FR-36): one plan builder feature over the chosen period. Rates are 0 to 1, null when there is nothing to divide by. */
    /**
     * requestsPerFinishedPlan and costPerFinishedPlan (V11 Phase 8): this
     * feature's requests and cost in the sessions of plans finished in the
     * period, divided by the number of those plans; null when none finished.
     */
    public record PlanFeatureMetrics(String feature, long requests, long suggestedItems, long addedItems, long editedItems,
                                     Double acceptanceRate, Double editRate, long ratings, Double thumbsUpRate,
                                     java.math.BigDecimal costUsd, java.math.BigDecimal averageCostUsd,
                                     Double requestsPerFinishedPlan, java.math.BigDecimal costPerFinishedPlan) {
    }

    /**
     * finishedPlans (V11, PB-FR-36): plans added from Build my plan in the
     * period, with the average AI requests and cost per finished plan (null
     * when there are none).
     */
    public record PlanMetrics(int days, List<PlanFeatureMetrics> features, long finishedPlans, Double requestsPerFinishedPlan,
                              java.math.BigDecimal costPerFinishedPlan) {
        public PlanMetrics {
            features = Copies.list(features);
        }
    
    }
    /**
     * V31 (section 7, DC-FR-65): one rule's first-check pass rate (DCM-02), its
     * results at save, and how often its SHOULD fails were accepted.
     */
    public record RuleAccuracy(String rule, long firstRuns, Double firstPassRate, long saves, long acceptedShould) {
    }

    /**
     * V31 accuracy metrics for admins. Rates are 0 to 1, null when there is
     * nothing to measure. DCM-04 and DCM-05 are guaranteed by the save gate
     * (DC-FR-56), so they show in savedValidRate (DCM-03).
     */
    public record PlanAccuracyMetrics(int days, long checkedSessions, Double firstCheckPassRate, List<RuleAccuracy> rules,
                                      long savedPlans, Double savedValidRate, long aiItemsChecked, Double aiDateConflictRate,
                                      long aiOwners, Double inventedOwnerRate) {
        public PlanAccuracyMetrics {
            rules = Copies.list(rules);
        }
    }

    /** V31 v1 (DC-FR-12): a vision statement worded from the participant's own sentence. */
    public record VisionStatementDraft(String statement, Long requestId) {
    }

    /**
     * V31 v1 (DC-FR-15, DC-FR-16): the coach's next question about a new dream,
     * or, when done, a restatement built from the participant's words. The
     * target date is the participant's own answer, never Claude's (R-07).
     */
    public record DreamIntake(String question, String field, boolean done, String title, String description, String whyImportant,
                              String successDefinition, java.time.LocalDate targetDate, Long requestId) {
    }

    /** V31 v1 step 3 (DC-FR-48): a dream's review rhythm. */
    public record ReviewRhythm(Long dreamId, boolean daily, String weeklyDay, Integer monthlyDay, boolean quarterly) {
    }

    /** V31 v1 step 3 (DC-FR-50): a review the rhythm says is due, and since when. */
    public record DueReview(Long dreamId, String dreamTitle, String reviewType, java.time.LocalDate dueSince) {
    }

    // V11 Phase 7: the plan assistant (PB-FR-41 to PB-FR-50).

    /**
     * One rule-based problem in a section. itemRef is "goal:12" or "step:34"
     * on the Plan page and the draft key in Build my plan. No AI is used.
     */
    public record SectionIssue(String kind, String itemType, String itemRef, String itemTitle, String problem, String fix) {
    }

    /** PB-FR-49: what the panel shows for a section, with or without AI. canPropose says the section takes change cards. */
    public record SectionCheck(String surface, String section, List<SectionIssue> issues, boolean canPropose) {
        public SectionCheck {
            issues = Copies.list(issues);
        }
    
    }

    /**
     * PB-FR-46: one proposed change. kind EDIT changes field (TITLE, SUCCESS,
     * WHY, DATE or OWNER) of itemRef to value (a date as YYYY-MM-DD).
     * ADD_STEP and ADD_TASK add title, owner and date under parentRef; ADD_RISK
     * adds an obstacle, optionally tied to parentRef. itemTitle and parentTitle
     * are the current titles, for display. date is null when Claude's date
     * broke a limit, so the participant picks one.
     */
    public record AssistantChange(String kind, String itemType, String itemRef, String itemTitle, String field, String value,
                                  String parentRef, String parentType, String parentTitle, String title, String owner,
                                  LocalDate date, String obstacleType, String severity, String solution, String reason) {
    }

    /** requestId: the answer to rate and count outcomes against (PB-FR-48). */
    public record AssistantProposals(List<AssistantChange> changes, String note, Long requestId) {
        public AssistantProposals {
            changes = Copies.list(changes);
        }
    
    }

    /** PB-FR-46: what a saved change card became on the Plan page. */
    public record AssistantApplied(String itemType, Long id) {
    }

    /**
     * Vision Map plan assistant: one thing holding the dream back, from the
     * built-in rules (kind, days stuck, what it holds up, what is missing) and,
     * when AI ran, a root cause, a first move and the kind of helper to ask.
     * itemType is TASK or STEP; kind is BLOCKED, WAITING or GAP (a step missing
     * knowledge, a skill or money with no helper yet).
     */
    public record BlockerItem(String itemType, Long itemId, String code, String title, String kind,
                              Long goalId, String goalTitle, Long stepId, String stepTitle,
                              String reason, Priority priority, LocalDate dueDate, boolean overdue,
                              BigDecimal daysStuck, int timesBlocked, int heldUpSteps, boolean goalAtRisk,
                              String obstacleType, boolean obstacleTypeGuessed, Long obstacleId, boolean hasHelper,
                              int score, String rootCause, String firstMove, String helper) {
    }

    /**
     * V28 (D-28-10, BA-FR-14, BA-FR-15): open work that looks stuck but is not
     * marked. signal is OVERDUE_NO_CHANGE, STALLED, SOMETHING_MISSING,
     * KEEPS_SLIPPING or AI. The evidence fields that apply are filled; the
     * suggested type and reason come from AI. A suggestion only: nothing is marked.
     */
    public record BlockerCandidate(String itemType, Long itemId, String code, String title, Long goalId, String goalTitle,
                                   Long stepId, String stepTitle, String signal, Integer daysOverdue, Integer daysSinceChange,
                                   Integer daysInProgress, BigDecimal progressPercent, int reschedules, String resources,
                                   String suggestedType, String suggestedReason, boolean fromAi) {
    }

    /** Counts are for the whole dream; blockers are ranked, biggest impact first. pattern is AI only. */
    public record BlockerAnalysis(List<BlockerItem> blockers, int blockedCount, int waitingCount, int gapCount,
                                  int heldUpSteps, String pattern, boolean aiChecked, Long requestId,
                                  List<BlockerCandidate> candidates) {
        public BlockerAnalysis {
            blockers = Copies.list(blockers);
            candidates = Copies.list(candidates);
        }
    }
}
