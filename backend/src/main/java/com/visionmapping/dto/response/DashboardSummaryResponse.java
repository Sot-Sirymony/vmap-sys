package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import lombok.Builder;

/**
 * One payload carrying everything the dashboard renders. The breakdown
 * fields (tasksByStatus onward) used to be computed client-side from seven
 * separate full-list fetches; serving them here lets the dashboard load
 * with a single request.
 */
@Builder
public record DashboardSummaryResponse(
        long totalVisionAreas,
        long activeDreams,
        long activeGoals,
        long activeTasks,
        long completedTasks,
        long overdueTasks,
        long blockedTasks,
        BigDecimal averageProgress,
        long tasksDueThisWeek,
        // Scoped to the dashboard's selectable window (default: current month).
        // Separate from the all-time counts above so the Excel export keeps its
        // all-time numbers while the dashboard tiles show the period.
        long tasksDueInPeriod,
        long completedTasksInPeriod,
        Map<String, Long> goalsByStatus,
        Map<String, Long> dreamsByVisionArea,
        Map<String, Long> tasksByStatus,
        Map<String, Long> tasksByPriority,
        Map<String, Long> activeObstaclesByType,
        Map<String, Long> partnersByStatus,
        Map<String, Long> reviewCadence,
        List<TrendPoint> progressTrend,
        List<AreaProgress> visionAreaProgress,
        List<TaskItemResponse> priorityTasks,
        // V25 DA-FR-02: the dashboard's "Next up" list. Overdue first, then due
        // today, then highest priority and earliest due date; open tasks only.
        List<TaskItemResponse> nextUpTasks,
        long weeksWithDiligence,
        long moonshotGoals,
        long moonshotDreams,
        Attention attention,
        EnergyBudget energyBudget,
        Gratitude gratitude,
        // V27 SR-FR-13: the Streamline card; null where the dashboard is built without it.
        Streamline streamline,
        // V102 (FR-102-12 to -14): what the Management report also says about late, blocked and off track.
        Signals signals
) {

    public DashboardSummaryResponse {
        goalsByStatus = Copies.map(goalsByStatus);
        dreamsByVisionArea = Copies.map(dreamsByVisionArea);
        tasksByStatus = Copies.map(tasksByStatus);
        tasksByPriority = Copies.map(tasksByPriority);
        activeObstaclesByType = Copies.map(activeObstaclesByType);
        partnersByStatus = Copies.map(partnersByStatus);
        reviewCadence = Copies.map(reviewCadence);
        progressTrend = Copies.list(progressTrend);
        visionAreaProgress = Copies.list(visionAreaProgress);
        priorityTasks = Copies.list(priorityTasks);
        nextUpTasks = Copies.list(nextUpTasks);
    }


    /**
     * V102: the plan's warning signs, decided by the rules of the Management report. blocked counts blockedTasks and
     * blockedSteps; criticalObstacles also holds those that are not on a step yet. V102.1: every number counts hidden
     * records too; the lists leave them out, so blocked can be more than the two lists, and hiddenCriticalObstacles
     * says how many critical obstacles are not in the list.
     */
    public record Signals(long blocked, List<SignalItem> blockedTasks, List<SignalItem> blockedSteps, long goalsOffTrack,
                          long goalsAtRisk, List<SignalItem> criticalObstacles, long hiddenCriticalObstacles) {
        public Signals {
            blockedTasks = Copies.list(blockedTasks);
            blockedSteps = Copies.list(blockedSteps);
            criticalObstacles = Copies.list(criticalObstacles);
        }
    }

    /** One task, step or obstacle: where it stands ("Goal › Step", null when not on a step) and what holds it up (null when not said). */
    public record SignalItem(Long id, String title, String where, String reason) {
    }

    /** V27 SR-FR-13: open reviews, items cut and brought back this quarter, and cycle time. */
    /** V32 (D-32-11): nudge is the week's Streamline suggestion, or null. */
    public record Streamline(long openReviews, long cutThisQuarter, long addedBackThisQuarter, BigDecimal medianCycleDays,
                             List<CyclePoint> cycleTrend, StreamlineResponses.Candidate nudge) {
        public Streamline {
            cycleTrend = Copies.list(cycleTrend);
        }
    }

    /** One week of the cycle-time trend: the median of tasks completed that week (null with fewer than 3). */
    public record CyclePoint(LocalDate weekEnd, BigDecimal medianDays, int tasks) {
    }

    /** Weekly sample of the running average task progress. */
    public record TrendPoint(LocalDate weekEnd, BigDecimal progress) {
    }

    /**
     * FR-34.2 / BR-28: the current calendar week's tasks (by due date), split
     * by energy demand, with CHARGE and DRAIN netted into a balance. Null
     * energy reads as NEUTRAL. `net` is positive when the week is more
     * energising than draining, negative when it's a net drain.
     */
    public record EnergyBudget(long charge, long neutral, long drain, long net) {
    }

    /** FR-59.2: the dashboard card — a rolling 7-day count plus the 2-3 most recent entries. */
    public record Gratitude(long countThisWeek, List<GratitudeEntryResponse> recent) {
        public Gratitude {
            recent = Copies.list(recent);
        }
    
    }

    /** Average goal progress for one vision area, pre-sorted lowest first. */
    public record AreaProgress(String name, BigDecimal progress) {
    }

    /**
     * V44: one obstacle or partner with no next action, for a dashboard row.
     * {@code detail} is the obstacle type and severity, or the partner status;
     * {@code date} is the partner's last contact (null for obstacles).
     */
    public record NextActionItem(Long id, String title, String detail, String secondary, java.time.LocalDate date) {
    }

    /**
     * Places where the map has stopped being a map: the method's own rules,
     * checked against the user's actual records. Each of these is a dead end a
     * user can accumulate silently — a dream with no goals is a wish, a complex
     * step with no tasks is a step nobody can start, a blocked task with no
     * partner is a task with nothing that will unblock it.
     *
     * These are lists, not counts, because the point is to click straight
     * through to the record and fix it.
     */
    public record Attention(
            List<TaskItemResponse> blockedTasksWithoutPartner,
            List<VisionStepResponse> complexStepsWithoutTasks,
            List<DreamResponse> dreamsWithoutGoals,
            List<GoalResponse> goalsWithoutSteps,
            List<GoalResponse> inactiveMoonshotGoals,
            List<DreamResponse> inactiveMoonshotDreams,
            // FR-37.1: areas with an active goal but no progress in the starvation
            // window while another area moved — being starved of attention.
            List<VisionAreaResponse> starvedVisionAreas,
            // V17 BL-FR-07: active obstacles that are not on a step yet.
            int unplacedObstacleCount,
            // V44 (FR-33): open obstacles with no open next action (their own or a helper's).
            int obstaclesWithoutNextAction,
            // V44 (FR-33): partners still to contact, contacted or waiting, with no open next action.
            int partnersWithoutNextAction,
            // V44 (UX Insights): up to five of each, so the dashboard can offer Convert, Create follow-up and Log contact.
            List<NextActionItem> obstaclesNeedingNextAction,
            List<NextActionItem> partnersNeedingNextAction,
            // V102.1: blocked tasks and critical obstacles on hidden records; counted, never named.
            int hiddenNeedingAttention
    ) {
        public Attention {
            blockedTasksWithoutPartner = Copies.list(blockedTasksWithoutPartner);
            complexStepsWithoutTasks = Copies.list(complexStepsWithoutTasks);
            dreamsWithoutGoals = Copies.list(dreamsWithoutGoals);
            goalsWithoutSteps = Copies.list(goalsWithoutSteps);
            inactiveMoonshotGoals = Copies.list(inactiveMoonshotGoals);
            inactiveMoonshotDreams = Copies.list(inactiveMoonshotDreams);
            starvedVisionAreas = Copies.list(starvedVisionAreas);
            obstaclesNeedingNextAction = Copies.list(obstaclesNeedingNextAction);
            partnersNeedingNextAction = Copies.list(partnersNeedingNextAction);
        }
    
    }
}
