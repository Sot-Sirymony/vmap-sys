package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.response.DashboardSummaryResponse;
import com.visionmapping.dto.response.DashboardSummaryResponse.SignalItem;
import com.visionmapping.dto.response.DashboardSummaryResponse.Signals;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.PlanLinked;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.LifecycleStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.service.report.PlanSignals;
import com.visionmapping.service.report.ReportRules;
import com.visionmapping.service.support.HiddenAnchors;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;

/**
 * The "needs attention" part of the dashboard: the method's own rules checked
 * against the participant's records (blocked tasks with no partner, complex
 * steps with no tasks, dreams with no goals, goals with no steps, stale
 * moonshots, starved areas). Read-only and derived from data already loaded,
 * so it is plain static code. Split out of DashboardService in BRD 13 EJ-FR-29.
 */
final class DashboardAttention {

    // FR-37.1: an area with an active goal but no progress in this many days —
    // while another area did move — is flagged as being starved of attention.
    private static final int STARVATION_WINDOW_DAYS = 14;

    private DashboardAttention() {
    }

    /**
     * The method's own rules, checked against the user's records. Everything here
     * is derived from lists already loaded above, so this costs one extra query
     * (steps) rather than four.
     */
    static DashboardSummaryResponse.Attention build(DashboardData data, VisionMappingMapper mapper, Instant now) {
        Set<Long> stepIdsWithTasks = data.tasks().stream()
                .map(task -> task.getStep().getId())
                .collect(Collectors.toSet());
        Set<Long> goalIdsWithSteps = data.steps().stream()
                .map(step -> step.getGoal().getId())
                .collect(Collectors.toSet());
        Set<Long> dreamIdsWithGoals = data.goals().stream()
                .map(goal -> goal.getDream().getId())
                .collect(Collectors.toSet());
        // A task counts as having a partner if any partner points at it.
        Set<Long> taskIdsWithPartner = data.partners().stream()
                .map(Partner::getRelatedTask)
                .filter(Objects::nonNull)
                .map(TaskItem::getId)
                .collect(Collectors.toSet());

        List<TaskItemResponse> blockedTasksWithoutPartner = inView(data.tasks()).stream()
                .filter(task -> task.getStatus() == WorkStatus.BLOCKED)
                .filter(task -> !taskIdsWithPartner.contains(task.getId()))
                .map(mapper::toResponse)
                .toList();

        // Business rule: a step marked complex should be broken into tasks.
        List<VisionStepResponse> complexStepsWithoutTasks = inView(data.steps()).stream()
                .filter(VisionStep::isComplex)
                .filter(step -> step.getStatus() != WorkStatus.COMPLETED)
                .filter(step -> !stepIdsWithTasks.contains(step.getId()))
                .map(mapper::toResponse)
                .toList();

        // A dream with no goals is still a wish — nothing can be executed on it.
        List<DreamResponse> dreamsWithoutGoals = inView(data.dreams()).stream()
                .filter(dream -> dream.getStatus() != DreamStatus.COMPLETED)
                .filter(dream -> !dreamIdsWithGoals.contains(dream.getId()))
                .map(mapper::toResponse)
                .toList();

        List<GoalResponse> goalsWithoutSteps = inView(data.goals()).stream()
                .filter(goal -> goal.getStatus() != WorkStatus.COMPLETED)
                .filter(goal -> !goalIdsWithSteps.contains(goal.getId()))
                .map(mapper::toResponse)
                .toList();

        // FR-25.2: a moonshot that never started is ambition going stale —
        // surfaced so the user either starts it or consciously revises it.
        List<GoalResponse> inactiveMoonshotGoals = inView(data.goals()).stream()
                .filter(Goal::isMoonshot)
                .filter(goal -> goal.getStatus() == WorkStatus.NOT_STARTED)
                .map(mapper::toResponse)
                .toList();

        // FR-31.4: same rule one level up — a moonshot dream still at the Idea
        // stage is ambition going stale, same as an unstarted moonshot goal.
        List<DreamResponse> inactiveMoonshotDreams = inView(data.dreams()).stream()
                .filter(Dream::isMoonshot)
                .filter(dream -> dream.getStatus() == DreamStatus.IDEA)
                .map(mapper::toResponse)
                .toList();

        return new DashboardSummaryResponse.Attention(
                blockedTasksWithoutPartner,
                complexStepsWithoutTasks,
                dreamsWithoutGoals,
                goalsWithoutSteps,
                inactiveMoonshotGoals,
                inactiveMoonshotDreams,
                starvedVisionAreas(data, mapper, now),
                // V17 BL-FR-07: blockers still waiting for a step (BL-FR-05).
                (int) data.obstacles().stream().filter(ObstacleService::needsPlacing).count(),
                (int) data.obstacles().stream().filter(DashboardAttention::obstacleWithoutNextAction).count(),
                (int) data.partners().stream().filter(DashboardAttention::partnerWithoutNextAction).count(),
                data.obstacles().stream()
                        .filter(DashboardAttention::obstacleWithoutNextAction)
                        .filter(obstacle -> !HiddenAnchors.isOnHidden(obstacle))
                        .sorted(java.util.Comparator.comparing((com.visionmapping.entity.Obstacle obstacle) -> obstacle.getSeverity().ordinal()).reversed()
                                .thenComparing(com.visionmapping.entity.Obstacle::getId))
                        .limit(NEXT_ACTION_ROWS)
                        .map(obstacle -> new DashboardSummaryResponse.NextActionItem(obstacle.getId(), obstacle.getTitle(),
                                obstacle.getObstacleType().name(), obstacle.getSeverity().name(), null))
                        .toList(),
                data.partners().stream()
                        .filter(DashboardAttention::partnerWithoutNextAction)
                        .sorted(java.util.Comparator.comparing(Partner::getLastContactOn, java.util.Comparator.nullsFirst(java.util.Comparator.naturalOrder()))
                                .thenComparing(Partner::getId))
                        .limit(NEXT_ACTION_ROWS)
                        .map(partner -> new DashboardSummaryResponse.NextActionItem(partner.getId(), partner.getName(),
                                partner.getStatus().name(), null, partner.getLastContactOn()))
                        .toList(),
                hiddenNeedingAttention(data));
    }

    /**
     * V102.1 (BRD 6.4): blocked tasks and critical open obstacles on records that are out of view. They are not named,
     * but the plan cannot be called clear while there are any.
     */
    private static int hiddenNeedingAttention(DashboardData data) {
        long blocked = data.tasks().stream()
                .filter(task -> task.getStatus() == WorkStatus.BLOCKED)
                .filter(TaskItem::isOutOfView)
                .count();
        long critical = data.obstacles().stream()
                .filter(obstacle -> obstacle.getSeverity() == com.visionmapping.entity.enums.Severity.CRITICAL)
                .filter(obstacle -> obstacle.getStatus() == com.visionmapping.entity.enums.ObstacleStatus.OPEN
                        || obstacle.getStatus() == com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
                .filter(HiddenAnchors::isOnHidden)
                .count();
        return Math.toIntExact(blocked + critical);
    }

    /**
     * V102 (FR-102-13): the numbers, and the lists behind Blocked and "Needs attention". Everything counts, as in the
     * report; what is out of view, and an obstacle on it, is not named (V102.1, BRD 6.4).
     */
    static Signals signals(PlanSignals signals) {
        List<SignalItem> tasks = inView(signals.blockedTasks()).stream()
                .map(task -> new SignalItem(task.getId(), task.getTitle(), where(task.getStep()), task.getBlockerReason())).toList();
        List<Obstacle> named = signals.criticalObstacles().stream()
                .filter(obstacle -> !HiddenAnchors.isOnHidden(obstacle)).sorted(Comparator.comparing(Obstacle::getId)).toList();
        List<SignalItem> steps = inView(signals.blockedSteps()).stream()
                .map(step -> new SignalItem(step.getId(), step.getTitle(), step.getGoal().getTitle(), named.stream()
                        .filter(obstacle -> isOn(step, obstacle)).findFirst().map(Obstacle::getTitle).orElse(null))).toList();
        List<SignalItem> critical = named.stream()
                .map(obstacle -> new SignalItem(obstacle.getId(), obstacle.getTitle(), where(stepOf(obstacle)), null)).toList();
        return new Signals((long) signals.blockedTasks().size() + signals.blockedSteps().size(), tasks, steps,
                signals.goals(ReportRules.Health.RED), signals.goals(ReportRules.Health.AMBER), critical,
                signals.criticalObstacles().size() - named.size());
    }

    private static boolean isOn(VisionStep step, Obstacle obstacle) {
        VisionStep blocked = stepOf(obstacle);
        return blocked != null && blocked.getId().equals(step.getId());
    }

    private static @Nullable VisionStep stepOf(Obstacle obstacle) {
        return obstacle.getRelatedTask() != null ? obstacle.getRelatedTask().getStep() : obstacle.getRelatedStep();
    }

    private static @Nullable String where(@Nullable VisionStep step) {
        return step == null ? null : step.getGoal().getTitle() + " › " + step.getTitle();
    }

    /** V44: how many obstacles and partners the dashboard lists with their actions. */
    static final int NEXT_ACTION_ROWS = 5;

    /** V44 (FR-33): an open obstacle that nothing is acting on yet. */
    public static boolean obstacleWithoutNextAction(com.visionmapping.entity.Obstacle obstacle) {
        boolean open = !obstacle.isArchived() && (obstacle.getStatus() == com.visionmapping.entity.enums.ObstacleStatus.OPEN
                || obstacle.getStatus() == com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS);
        return open && !obstacle.hasOpenAction()
                && obstacle.getHelperLinks().stream().noneMatch(com.visionmapping.entity.ObstacleHelper::hasOpenAction);
    }

    /** V44 (FR-33): a partner still being approached that has no next action. */
    public static boolean partnerWithoutNextAction(Partner partner) {
        boolean pending = !partner.isArchived() && (partner.getStatus() == com.visionmapping.entity.enums.PartnerStatus.TO_CONTACT
                || partner.getStatus() == com.visionmapping.entity.enums.PartnerStatus.CONTACTED
                || partner.getStatus() == com.visionmapping.entity.enums.PartnerStatus.WAITING);
        return pending && !partner.hasOpenAction();
    }

    /**
     * FR-37.1 (BR-31): areas being starved of attention — an active goal but no
     * task progress logged in the last {@value #STARVATION_WINDOW_DAYS} days,
     * *while at least one other area did move* in that window. The "another area
     * moved" gate is what makes this an imbalance signal rather than a
     * holiday-lull false alarm. Purely computed and read-only: it never mutates
     * or persists anything, and it naturally yields nothing in an area-scoped
     * view (a cross-area comparison needs more than one area).
     */
    private static List<VisionAreaResponse> starvedVisionAreas(DashboardData data, VisionMappingMapper mapper, Instant now) {
        Instant cutoff = now.minus(STARVATION_WINDOW_DAYS, ChronoUnit.DAYS);
        Set<Long> areasWithRecentProgress = data.progressLogs().stream()
                .filter(log -> log.getLoggedAt() != null && !log.getLoggedAt().isBefore(cutoff))
                .map(PlanLinked::linkedVisionAreaId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        // No area moved at all → a global lull, not an imbalance. Flag nothing.
        if (areasWithRecentProgress.isEmpty()) {
            return List.of();
        }
        Set<Long> areasWithActiveGoal = data.goals().stream()
                .filter(DashboardService::isOpenGoal)
                .map(Goal::visionAreaId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return inView(data.areas()).stream()
                .filter(area -> area.getStatus() != LifecycleStatus.ARCHIVED)
                .filter(area -> areasWithActiveGoal.contains(area.getId()))
                .filter(area -> !areasWithRecentProgress.contains(area.getId()))
                .map(mapper::toResponse)
                .toList();
    }
}
