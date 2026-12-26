package com.visionmapping.service;

import static org.mockito.Mockito.mock;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.response.DashboardSummaryResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.GratitudeEntry;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.ProgressLog;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.EnergyDemand;
import com.visionmapping.entity.enums.GratitudeCategory;
import com.visionmapping.entity.enums.LifecycleStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.GratitudeEntryRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.ProgressLogRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionAreaRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.UserScope;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * Unit tests for {@link DashboardService}'s aggregation: overdue/blocked/moonshot
 * counts, per-area progress ordering, top-priority selection, and the progress
 * trend. Repositories are mocked; Mockito returns empty lists for the ones a
 * given case does not stub.
 */
@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock private UserScope userScope;
    @Mock private VisionAreaRepository visionAreaRepository;
    @Mock private DreamRepository dreamRepository;
    @Mock private GoalRepository goalRepository;
    @Mock private VisionStepRepository visionStepRepository;
    @Mock private TaskItemRepository taskItemRepository;
    @Mock private PartnerRepository partnerRepository;
    @Mock private CommunicationMessageRepository communicationMessageRepository;
    @Mock private ReviewRepository reviewRepository;
    @Mock private ObstacleRepository obstacleRepository;
    @Mock private ProgressLogRepository progressLogRepository;
    @Mock private GratitudeEntryRepository gratitudeEntryRepository;

    private DashboardService service;
    private AppUser testUser;

    @BeforeEach
    void setUp() {
        EntityLookup lookup = new EntityLookup(userScope, visionAreaRepository, dreamRepository, goalRepository,
                visionStepRepository, taskItemRepository, partnerRepository, communicationMessageRepository,
                reviewRepository, obstacleRepository, progressLogRepository,
                mock(com.visionmapping.repository.AppUserRepository.class));
        service = new DashboardService(lookup, new VisionMappingMapper(), visionAreaRepository,
                dreamRepository, goalRepository, visionStepRepository, taskItemRepository, partnerRepository,
                reviewRepository, obstacleRepository, progressLogRepository, gratitudeEntryRepository,
                Clock.systemDefaultZone());

        testUser = AppUser.builder()
                .id(1L)
                .fullName("Test User")
                .email("test@example.com")
                .passwordHash("hash")
                .role(UserRole.USER)
                .status(UserStatus.ACTIVE)
                .build();
        lenient().when(userScope.currentUser()).thenReturn(testUser);
    }

    private VisionArea visionArea(Long id) {
        return VisionArea.builder().id(id).user(testUser).code("VA-001").name("Career")
                .priority(Priority.HIGH).status(LifecycleStatus.ACTIVE).build();
    }

    private Dream dream(Long id, VisionArea area) {
        return Dream.builder().id(id).user(testUser).visionArea(area).code("D-001").title("Dream")
                .dreamType(com.visionmapping.entity.enums.DreamType.LONG_TERM).priority(Priority.HIGH)
                .status(DreamStatus.ACTIVE).build();
    }

    private Goal goal(Long id, Dream dream, WorkStatus status, BigDecimal progress, boolean manualOverride) {
        return Goal.builder().id(id).user(testUser).dream(dream).code("G-001").title("Goal")
                .priority(Priority.HIGH).status(status).progressPercent(progress)
                .manualProgressOverride(manualOverride).build();
    }

    private VisionStep step(Long id, Goal goal, WorkStatus status, BigDecimal progress, boolean complex, boolean manualOverride) {
        return VisionStep.builder().id(id).user(testUser).goal(goal).code("S-001").title("Step")
                .sequenceNumber(1).complex(complex).priority(Priority.HIGH).status(status)
                .progressPercent(progress).manualProgressOverride(manualOverride).build();
    }

    private TaskItem task(Long id, VisionStep step, WorkStatus status, BigDecimal progress) {
        return TaskItem.builder().id(id).user(testUser).step(step).code("T-001").title("Task")
                .owner("Owner").priority(Priority.HIGH).dueDate(LocalDate.now().plusDays(5))
                .status(status).progressPercent(progress).build();
    }

    private TaskItem taskWithEnergy(Long id, VisionStep step, LocalDate dueDate, EnergyDemand energyDemand) {
        return TaskItem.builder().id(id).user(testUser).step(step).code("T-001").title("Task")
                .owner("Owner").priority(Priority.HIGH).dueDate(dueDate)
                .status(WorkStatus.NOT_STARTED).progressPercent(BigDecimal.ZERO)
                .energyDemand(energyDemand).build();
    }

    private ProgressLog progressLog(Long id, TaskItem task, Instant loggedAt) {
        return ProgressLog.builder().id(id).user(testUser).relatedTask(task)
                .progressPercentBefore(BigDecimal.ZERO).progressPercentAfter(BigDecimal.TEN)
                .loggedAt(loggedAt).archived(false).build();
    }



    private Partner partnerFor(Long id, TaskItem task) {
        return Partner.builder().id(id).user(testUser).code("P-001").name("Mentor")
                .supportType(PartnerSupportType.MENTOR).status(PartnerStatus.ACTIVE)
                .relatedTask(task).build();
    }

    @Test
    void scopingToOneAreaExcludesEveryOtherAreasRecords() {
        VisionArea career = visionArea(1L);
        VisionArea health = VisionArea.builder().id(2L).user(testUser).code("VA-002").name("Health")
                .priority(Priority.HIGH).status(LifecycleStatus.ACTIVE).build();

        Dream careerDream = dream(1L, career);
        Dream healthDream = dream(2L, health);
        Goal careerGoal = goal(10L, careerDream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(40), false);
        Goal healthGoal = goal(11L, healthDream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(80), false);
        VisionStep careerStep = step(20L, careerGoal, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        VisionStep healthStep = step(21L, healthGoal, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        TaskItem careerTask = task(30L, careerStep, WorkStatus.BLOCKED, BigDecimal.ZERO);
        TaskItem healthTask = task(31L, healthStep, WorkStatus.BLOCKED, BigDecimal.ZERO);

        when(visionAreaRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(career, health));
        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerDream, healthDream));
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerGoal, healthGoal));
        when(visionStepRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerStep, healthStep));
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerTask, healthTask));

        DashboardSummaryResponse careerOnly = service.buildDashboardSummary(1L);

        // Every number recomputes for the area — a count, an average, a breakdown,
        // and the attention findings all have to drop the other area's records.
        assertThat(careerOnly.totalVisionAreas()).isEqualTo(1);
        assertThat(careerOnly.activeDreams()).isEqualTo(1);
        assertThat(careerOnly.blockedTasks()).isEqualTo(1);
        assertThat(careerOnly.averageProgress()).isEqualByComparingTo(BigDecimal.valueOf(40).setScale(2));
        assertThat(careerOnly.attention().blockedTasksWithoutPartner())
                .extracting(com.visionmapping.dto.response.TaskItemResponse::id)
                .containsExactly(30L);

        DashboardSummaryResponse everything = service.buildDashboardSummary(null);

        assertThat(everything.totalVisionAreas()).isEqualTo(2);
        assertThat(everything.blockedTasks()).isEqualTo(2);
        assertThat(everything.averageProgress()).isEqualByComparingTo(BigDecimal.valueOf(60).setScale(2));
    }

    @Test
    void periodScopesDueAndCompletedTasksToTheWindow() {
        VisionStep parentStep = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false),
                WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);

        TaskItem dueInside = task(30L, parentStep, WorkStatus.NOT_STARTED, BigDecimal.ZERO);
        dueInside.setDueDate(LocalDate.of(2026, 3, 15));
        TaskItem dueOutside = task(31L, parentStep, WorkStatus.NOT_STARTED, BigDecimal.ZERO);
        dueOutside.setDueDate(LocalDate.of(2026, 5, 1));
        TaskItem completedInside = task(32L, parentStep, WorkStatus.COMPLETED, BigDecimal.valueOf(100));
        completedInside.changeStatus(WorkStatus.COMPLETED, fixedAt(LocalDate.of(2026, 3, 20)));
        TaskItem completedOutside = task(33L, parentStep, WorkStatus.COMPLETED, BigDecimal.valueOf(100));
        completedOutside.changeStatus(WorkStatus.COMPLETED, fixedAt(LocalDate.of(2026, 1, 5)));

        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(dueInside, dueOutside, completedInside, completedOutside));

        DashboardSummaryResponse march = service.buildDashboardSummary(
                null, LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 31));

        // Only the two records whose date falls inside March are counted.
        assertThat(march.tasksDueInPeriod()).isEqualTo(1);
        assertThat(march.completedTasksInPeriod()).isEqualTo(1);
    }

    @Test
    void energyBudgetNetsThisWeeksChargeAgainstDrainAndTreatsNullAsNeutral() {
        VisionStep parentStep = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false),
                WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        LocalDate today = LocalDate.now();
        LocalDate outsideThisWeek = today.plusDays(30);
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(
                taskWithEnergy(30L, parentStep, today, EnergyDemand.CHARGE),
                taskWithEnergy(31L, parentStep, today, EnergyDemand.DRAIN),
                taskWithEnergy(32L, parentStep, today, EnergyDemand.DRAIN),
                taskWithEnergy(33L, parentStep, today, null),               // null reads as NEUTRAL (BR-27)
                taskWithEnergy(34L, parentStep, outsideThisWeek, EnergyDemand.CHARGE)));  // excluded — not this week

        DashboardSummaryResponse.EnergyBudget budget = service.buildDashboardSummary().energyBudget();

        assertThat(budget.charge()).isEqualTo(1);
        assertThat(budget.neutral()).isEqualTo(1);
        assertThat(budget.drain()).isEqualTo(2);
        assertThat(budget.net()).isEqualTo(-1);
    }

    @Test
    void attentionFlagsAnAreaStarvedOfProgressWhileAnotherAreaMoved() {
        VisionArea career = visionArea(1L);
        VisionArea health = visionArea(2L);
        VisionStep careerStep = step(20L, goal(10L, dream(1L, career), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false),
                WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        Goal healthGoal = goal(11L, dream(2L, health), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false);
        TaskItem careerTask = task(30L, careerStep, WorkStatus.IN_PROGRESS, BigDecimal.TEN);

        when(visionAreaRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(career, health));
        when(goalRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(careerStep.getGoal(), healthGoal));
        // Career moved yesterday; Health has an active goal but no recent progress.
        when(progressLogRepository.findTrendWindow(eq(1L), any(Instant.class)))
                .thenReturn(List.of(progressLog(40L, careerTask, Instant.now().minus(1, ChronoUnit.DAYS))));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.attention().starvedVisionAreas()).extracting(area -> area.id()).containsExactly(2L);
    }

    @Test
    void attentionFlagsNoStarvationWhenNoAreaMovedAtAll() {
        VisionArea career = visionArea(1L);
        VisionArea health = visionArea(2L);
        Goal careerGoal = goal(10L, dream(1L, career), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false);
        Goal healthGoal = goal(11L, dream(2L, health), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false);

        when(visionAreaRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(career, health));
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerGoal, healthGoal));
        // No progress anywhere in the window → a global lull, not an imbalance.

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.attention().starvedVisionAreas()).isEmpty();
    }

    @Test
    void attentionFlagsComplexStepsThatHaveNoTasks() {
        Goal parentGoal = goal(10L, dream(1L, visionArea(1L)), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false);
        VisionStep complexWithoutTasks = step(20L, parentGoal, WorkStatus.NOT_STARTED, BigDecimal.ZERO, true, false);
        VisionStep complexWithTasks = step(21L, parentGoal, WorkStatus.NOT_STARTED, BigDecimal.ZERO, true, false);
        VisionStep simpleWithoutTasks = step(22L, parentGoal, WorkStatus.NOT_STARTED, BigDecimal.ZERO, false, false);

        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(parentGoal));
        when(visionStepRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(complexWithoutTasks, complexWithTasks, simpleWithoutTasks));
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(task(30L, complexWithTasks, WorkStatus.NOT_STARTED, BigDecimal.ZERO)));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        // A simple step needs no tasks — only a complex one is a dead end.
        assertThat(summary.attention().complexStepsWithoutTasks())
                .extracting(com.visionmapping.dto.response.VisionStepResponse::id)
                .containsExactly(20L);
    }

    @Test
    void attentionFlagsBlockedTasksWithNoPartnerToUnblockThem() {
        VisionStep parentStep = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false),
                WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        TaskItem blockedWithPartner = task(30L, parentStep, WorkStatus.BLOCKED, BigDecimal.ZERO);
        TaskItem blockedAlone = task(31L, parentStep, WorkStatus.BLOCKED, BigDecimal.ZERO);
        TaskItem movingAlong = task(32L, parentStep, WorkStatus.IN_PROGRESS, BigDecimal.ZERO);

        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(blockedWithPartner, blockedAlone, movingAlong));
        when(partnerRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(partnerFor(40L, blockedWithPartner)));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.attention().blockedTasksWithoutPartner())
                .extracting(com.visionmapping.dto.response.TaskItemResponse::id)
                .containsExactly(31L);
    }

    @Test
    void attentionFlagsDreamsWithNoGoalsAndGoalsWithNoSteps() {
        VisionArea area = visionArea(1L);
        Dream dreamWithGoals = dream(1L, area);
        Dream dreamAlone = dream(2L, area);
        Goal goalWithSteps = goal(10L, dreamWithGoals, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false);
        Goal goalAlone = goal(11L, dreamWithGoals, WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);

        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(dreamWithGoals, dreamAlone));
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(goalWithSteps, goalAlone));
        when(visionStepRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(step(20L, goalWithSteps, WorkStatus.NOT_STARTED, BigDecimal.ZERO, false, false)));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.attention().dreamsWithoutGoals())
                .extracting(com.visionmapping.dto.response.DreamResponse::id)
                .containsExactly(2L);
        assertThat(summary.attention().goalsWithoutSteps())
                .extracting(com.visionmapping.dto.response.GoalResponse::id)
                .containsExactly(11L);
    }

    @Test
    void attentionIgnoresCompletedRecords() {
        Dream completedDream = dream(1L, visionArea(1L));
        completedDream.changeStatus(DreamStatus.COMPLETED);
        Goal completedGoal = goal(10L, completedDream, WorkStatus.COMPLETED, BigDecimal.valueOf(100), false);
        VisionStep completedComplexStep = step(20L, completedGoal, WorkStatus.COMPLETED, BigDecimal.valueOf(100), true, false);

        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(completedDream));
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(completedGoal));
        when(visionStepRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(completedComplexStep));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        // Finished work is not a dead end — nagging about it would train users to
        // ignore the panel.
        assertThat(summary.attention().dreamsWithoutGoals()).isEmpty();
        assertThat(summary.attention().goalsWithoutSteps()).isEmpty();
        assertThat(summary.attention().complexStepsWithoutTasks()).isEmpty();
    }

    @Test
    void dashboardCountsOverdueTasksExcludingCompletedOnes() {
        VisionStep step = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false),
                WorkStatus.NOT_STARTED, BigDecimal.ZERO, false, false);
        TaskItem overdue = task(30L, step, WorkStatus.IN_PROGRESS, BigDecimal.ZERO);
        overdue.setDueDate(LocalDate.now().minusDays(1));
        TaskItem overdueButCompleted = task(31L, step, WorkStatus.COMPLETED, BigDecimal.valueOf(100));
        overdueButCompleted.setDueDate(LocalDate.now().minusDays(1));
        TaskItem dueThisWeek = task(32L, step, WorkStatus.NOT_STARTED, BigDecimal.ZERO);
        dueThisWeek.setDueDate(LocalDate.now().plusDays(3));

        when(visionAreaRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of());
        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of());
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(step.getGoal()));
        when(visionStepRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(step));
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(overdue, overdueButCompleted, dueThisWeek));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.overdueTasks()).isEqualTo(1);
        assertThat(summary.completedTasks()).isEqualTo(1);
        assertThat(summary.activeTasks()).isEqualTo(2);
        assertThat(summary.tasksDueThisWeek()).isEqualTo(1);
    }

    @Test
    void dashboardAggregatesGoalStatusCountsAndAverageProgress() {
        Dream dream = dream(1L, visionArea(1L));
        Goal g1 = goal(10L, dream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(50), false);
        Goal g2 = goal(11L, dream, WorkStatus.COMPLETED, BigDecimal.valueOf(100), false);
        Goal g3 = goal(12L, dream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(30), false);

        when(visionAreaRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of());
        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of());
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(g1, g2, g3));
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of());

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.averageProgress()).isEqualByComparingTo("60.00");
        assertThat(summary.goalsByStatus()).containsEntry("IN_PROGRESS", 2L).containsEntry("COMPLETED", 1L);
        assertThat(summary.activeGoals()).isEqualTo(2);
    }








    // --- Dashboard characterization (pins behavior before the Clean Code split) --

    @Test
    void dashboardAveragesGoalProgressPerVisionAreaSortedAscending() {
        VisionArea career = visionArea(1L);
        VisionArea health = visionArea(2L);
        health.setName("Health");
        Dream careerDream = dream(1L, career);
        Dream healthDream = dream(2L, health);
        Goal careerGoalA = goal(10L, careerDream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(80), false);
        Goal careerGoalB = goal(11L, careerDream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(40), false);
        Goal healthGoal = goal(12L, healthDream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(20), false);

        when(visionAreaRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(career, health));
        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerDream, healthDream));
        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(careerGoalA, careerGoalB, healthGoal));
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of());

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        // Health (20) sorts before Career (avg of 80 and 40 = 60), rounded to whole percent.
        assertThat(summary.visionAreaProgress()).hasSize(2);
        assertThat(summary.visionAreaProgress().get(0).name()).isEqualTo("Health");
        assertThat(summary.visionAreaProgress().get(0).progress()).isEqualByComparingTo("20");
        assertThat(summary.visionAreaProgress().get(1).name()).isEqualTo("Career");
        assertThat(summary.visionAreaProgress().get(1).progress()).isEqualByComparingTo("60");
        assertThat(summary.dreamsByVisionArea()).containsEntry("Career", 1L).containsEntry("Health", 1L);
    }

    @Test
    void attentionFlagsInactiveMoonshotGoals() {
        Dream dream = dream(1L, visionArea(1L));
        Goal stale = goal(10L, dream, WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);
        stale.setMoonshot(true);
        Goal moving = goal(11L, dream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(20), false);
        moving.setMoonshot(true);
        Goal standardIdle = goal(12L, dream, WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);

        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(stale, moving, standardIdle));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.attention().inactiveMoonshotGoals())
                .extracting(com.visionmapping.dto.response.GoalResponse::id)
                .containsExactly(10L);
    }

    @Test
    void dashboardCountsMoonshotGoalsAndBlockedTasks() {
        Dream dream = dream(1L, visionArea(1L));
        Goal moonshot = goal(10L, dream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(10), false);
        moonshot.setMoonshot(true);
        Goal standard = goal(11L, dream, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(10), false);
        VisionStep step = step(20L, moonshot, WorkStatus.NOT_STARTED, BigDecimal.ZERO, false, false);
        TaskItem blocked = task(30L, step, WorkStatus.BLOCKED, BigDecimal.ZERO);

        when(goalRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(moonshot, standard));
        when(visionStepRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(step));
        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(blocked));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.moonshotGoals()).isEqualTo(1);
        assertThat(summary.blockedTasks()).isEqualTo(1);
    }

    @Test
    void dashboardCountsMoonshotDreams() {
        VisionArea area = visionArea(1L);
        Dream moonshotDream = dream(1L, area);
        moonshotDream.setMoonshot(true);
        Dream standardDream = dream(2L, area);

        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(moonshotDream, standardDream));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.moonshotDreams()).isEqualTo(1);
    }

    @Test
    void attentionFlagsInactiveMoonshotDreams() {
        VisionArea area = visionArea(1L);
        Dream stale = dream(1L, area);
        stale.setMoonshot(true);
        stale.changeStatus(DreamStatus.IDEA);
        Dream moving = dream(2L, area);
        moving.setMoonshot(true);
        moving.changeStatus(DreamStatus.ACTIVE);
        Dream standardIdea = dream(3L, area);
        standardIdea.changeStatus(DreamStatus.IDEA);

        when(dreamRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(List.of(stale, moving, standardIdea));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.attention().inactiveMoonshotDreams())
                .extracting(com.visionmapping.dto.response.DreamResponse::id)
                .containsExactly(1L);
    }

    @Test
    void dashboardTopPriorityTasksExcludeCompletedAndCapAtFive() {
        VisionStep step = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false),
                WorkStatus.NOT_STARTED, BigDecimal.ZERO, false, false);
        List<TaskItem> tasks = new java.util.ArrayList<>();
        for (long i = 0; i < 6; i++) {
            tasks.add(task(30L + i, step, WorkStatus.IN_PROGRESS, BigDecimal.ZERO));
        }
        TaskItem completed = task(40L, step, WorkStatus.COMPLETED, BigDecimal.valueOf(100));
        completed.setPriority(Priority.CRITICAL);
        tasks.add(completed);

        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L)).thenReturn(tasks);

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.priorityTasks()).hasSize(5);
        assertThat(summary.priorityTasks()).noneMatch(task -> task.status() == WorkStatus.COMPLETED);
    }

    @Test
    void dashboardNextUpPutsOverdueThenTodayBeforePriority() {
        VisionStep step = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false),
                WorkStatus.NOT_STARTED, BigDecimal.ZERO, false, false);
        LocalDate today = LocalDate.now();
        TaskItem criticalLater = task(31L, step, WorkStatus.NOT_STARTED, BigDecimal.ZERO);
        criticalLater.setPriority(Priority.CRITICAL);
        criticalLater.setDueDate(today.plusDays(20));
        TaskItem lowOverdue = task(32L, step, WorkStatus.BLOCKED, BigDecimal.ZERO);
        lowOverdue.setPriority(Priority.LOW);
        lowOverdue.setDueDate(today.minusDays(3));
        TaskItem mediumToday = task(33L, step, WorkStatus.IN_PROGRESS, BigDecimal.ZERO);
        mediumToday.setPriority(Priority.MEDIUM);
        mediumToday.setDueDate(today);
        TaskItem highSoon = task(34L, step, WorkStatus.NOT_STARTED, BigDecimal.ZERO);
        highSoon.setDueDate(today.plusDays(2));
        TaskItem highOverdueDone = task(35L, step, WorkStatus.COMPLETED, BigDecimal.valueOf(100));
        highOverdueDone.setDueDate(today.minusDays(1));

        when(taskItemRepository.findByUser_IdAndArchivedFalse(1L))
                .thenReturn(List.of(criticalLater, lowOverdue, mediumToday, highSoon, highOverdueDone));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.nextUpTasks()).extracting(TaskItemResponse::id).containsExactly(32L, 33L, 31L, 34L);
        // The priority list keeps its own order: highest priority first.
        assertThat(summary.priorityTasks().get(0).id()).isEqualTo(31L);
    }

    @Test
    void dashboardProgressTrendCarriesLatestLoggedAverageToTheFinalWeek() {
        VisionStep step = step(20L, goal(10L, dream(1L, visionArea(1L)), WorkStatus.IN_PROGRESS, BigDecimal.valueOf(40), false),
                WorkStatus.IN_PROGRESS, BigDecimal.valueOf(40), false, false);
        TaskItem task = task(30L, step, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(40));
        ProgressLog log = ProgressLog.builder()
                .id(1L).user(testUser).relatedTask(task)
                .progressPercentBefore(BigDecimal.ZERO).progressPercentAfter(BigDecimal.valueOf(40))
                .loggedAt(java.time.Instant.now().minus(java.time.Duration.ofDays(2)))
                .build();

        when(progressLogRepository.findTrendWindow(eq(1L), any(Instant.class))).thenReturn(List.of(log));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.progressTrend()).isNotEmpty();
        assertThat(summary.progressTrend().get(summary.progressTrend().size() - 1).progress())
                .isEqualByComparingTo("40.00");
    }

    @Test
    void gratitudeCardReportsThisWeeksCountAndRecentEntries() {
        GratitudeEntry recent = GratitudeEntry.builder()
                .id(1L).user(testUser).category(GratitudeCategory.PERSON).description("A mentor's advice")
                .archived(false).build();

        when(gratitudeEntryRepository.countByUser_IdAndArchivedFalseAndCreatedAtAfter(eq(1L), any(Instant.class)))
                .thenReturn(1L);
        when(gratitudeEntryRepository.findByUser_IdAndArchivedFalseOrderByCreatedAtDesc(eq(1L), any(Pageable.class)))
                .thenReturn(List.of(recent));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.gratitude().countThisWeek()).isEqualTo(1);
        assertThat(summary.gratitude().recent()).hasSize(1);
        assertThat(summary.gratitude().recent().get(0).description()).isEqualTo("A mentor's advice");
    }

    @Test
    void gratitudeCardAsksTheDatabaseForOnlyTheThreeMostRecentEntries() {
        GratitudeEntry newest = GratitudeEntry.builder()
                .id(1L).user(testUser).category(GratitudeCategory.OTHER).description("One").archived(false).build();

        // The cap is now part of the query, so the test pins the page request
        // rather than trimming a full list in memory.
        when(gratitudeEntryRepository.findByUser_IdAndArchivedFalseOrderByCreatedAtDesc(1L, PageRequest.of(0, 3)))
                .thenReturn(List.of(newest));

        DashboardSummaryResponse summary = service.buildDashboardSummary();

        assertThat(summary.gratitude().recent()).hasSize(1);
        verify(gratitudeEntryRepository, never()).findByUser_IdAndArchivedFalseOrderByCreatedAtDesc(1L);
    }

    /** A clock fixed at the start of the given day (UTC), so a completed task gets that completion time. */
    private static Clock fixedAt(LocalDate day) {
        return Clock.fixed(day.atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC);
    }
}
