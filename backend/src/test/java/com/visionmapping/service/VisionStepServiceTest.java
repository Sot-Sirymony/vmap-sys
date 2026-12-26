package com.visionmapping.service;

import static org.mockito.Mockito.mock;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.LifecycleStatus;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.GratitudeEntryRepository;
import com.visionmapping.repository.IdealPartnerProfileRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.ProgressLogRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionAreaRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.ArchiveCascade;
import com.visionmapping.service.support.ArchiveRestorer;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.PermanentDeleteCascade;
import com.visionmapping.service.support.ProgressCalculator;
import com.visionmapping.service.support.ProgressOverride;
import com.visionmapping.service.support.Rollups;
import com.visionmapping.util.UserScope;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/**
 * Complex-step completion rule and archive/roll-up behavior for
 * {@link VisionStepService}.
 */
@ExtendWith(MockitoExtension.class)
class VisionStepServiceTest {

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
    @Mock
    private GratitudeEntryRepository gratitudeEntryRepository;

    @Mock private ProgressLogRepository progressLogRepository;
    @Mock private IdealPartnerProfileRepository idealPartnerProfileRepository;

    private VisionStepService service;
    private AppUser testUser;

    @BeforeEach
    void setUp() {
        EntityLookup lookup = new EntityLookup(userScope, visionAreaRepository, dreamRepository, goalRepository,
                visionStepRepository, taskItemRepository, partnerRepository, communicationMessageRepository,
                reviewRepository, obstacleRepository, progressLogRepository,
                mock(com.visionmapping.repository.AppUserRepository.class));
        ProgressCalculator progress = new ProgressCalculator(visionStepRepository, taskItemRepository);
        ArchiveCascade archiveCascade = new ArchiveCascade(lookup, dreamRepository, goalRepository,
                visionStepRepository, taskItemRepository, idealPartnerProfileRepository);
        ArchiveRestorer archiveRestorer = new ArchiveRestorer(lookup, visionAreaRepository, dreamRepository, goalRepository,
                visionStepRepository, taskItemRepository, partnerRepository, archiveCascade,
                new ProgressCalculator(visionStepRepository, taskItemRepository));
        PermanentDeleteCascade permanentDeleteCascade = new PermanentDeleteCascade(lookup, visionAreaRepository,
                dreamRepository, goalRepository, visionStepRepository, taskItemRepository, partnerRepository,
                communicationMessageRepository, reviewRepository, obstacleRepository, progressLogRepository, gratitudeEntryRepository, idealPartnerProfileRepository);
        service = new VisionStepService(lookup, progress, archiveCascade, archiveRestorer, permanentDeleteCascade,
                new VisionMappingMapper(), visionStepRepository, taskItemRepository, java.time.Clock.systemDefaultZone(),
                new com.visionmapping.service.support.ObstacleAnchorSync(org.mockito.Mockito.mock(com.visionmapping.repository.ObstacleRepository.class)));
        testUser = AppUser.builder().id(1L).fullName("Test User").email("test@example.com")
                .passwordHash("hash").role(UserRole.USER).status(UserStatus.ACTIVE).build();
        lenient().when(userScope.currentUser()).thenReturn(testUser);
    }

    private VisionArea visionArea(Long id) {
        return VisionArea.builder().id(id).user(testUser).code("VA-001").name("Career")
                .priority(Priority.HIGH).status(LifecycleStatus.ACTIVE).build();
    }

    private Dream dream(Long id, VisionArea area) {
        return Dream.builder().id(id).user(testUser).visionArea(area).code("D-001").title("Dream")
                .dreamType(DreamType.LONG_TERM).priority(Priority.HIGH).status(DreamStatus.ACTIVE).build();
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
                .owner("Owner").priority(Priority.HIGH).dueDate(java.time.LocalDate.now().plusDays(5))
                .status(status).progressPercent(progress).build();
    }

    private com.visionmapping.dto.request.VisionStepRequest requestFrom(VisionStep step) {
        return new com.visionmapping.dto.request.VisionStepRequest(step.getGoal().getId(), step.getTitle(),
                step.getDescription(), "Me", step.getSequenceNumber(), step.isComplex(), step.getPriority(),
                step.getTargetDate(), step.getStatus(), step.getResources(), null, null);
    }

    @Test
    void completingComplexStepWithNoTasksThrows() {
        Goal goal = goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);
        VisionStep complexStep = step(20L, goal, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, true, false);
        when(visionStepRepository.findById(20L)).thenReturn(Optional.of(complexStep));
        when(taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(20L, 1L)).thenReturn(List.of());

        assertThatThrownBy(() -> service.updateStepStatus(20L, WorkStatus.COMPLETED, ProgressOverride.NONE))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessage("A complex step must have at least one task before it can be completed.");
    }

    @Test
    void completingComplexStepWithATaskSucceeds() {
        Goal goal = goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);
        VisionStep complexStep = step(20L, goal, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, true, false);
        TaskItem existingTask = task(30L, complexStep, WorkStatus.COMPLETED, BigDecimal.valueOf(100));
        when(visionStepRepository.findById(20L)).thenReturn(Optional.of(complexStep));
        when(taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(20L, 1L)).thenReturn(List.of(existingTask));
        when(visionStepRepository.rollUpForGoal(10L, 1L)).thenAnswer(invocation -> Rollups.ofSteps(List.of(complexStep)));

        service.updateStepStatus(20L, WorkStatus.COMPLETED, ProgressOverride.NONE);

        assertThat(complexStep.getStatus()).isEqualTo(WorkStatus.COMPLETED);
    }

    @Test
    void stepEarlierThanTaskDueDateThrows() {
        Goal goal = goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);
        VisionStep step = step(20L, goal, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        step.setTargetDate(java.time.LocalDate.of(2026, 1, 1));
        TaskItem existingTask = task(30L, step, WorkStatus.IN_PROGRESS, BigDecimal.ZERO);
        existingTask.setDueDate(java.time.LocalDate.of(2026, 6, 1));
        when(visionStepRepository.findById(20L)).thenReturn(Optional.of(step));
        when(goalRepository.findById(10L)).thenReturn(Optional.of(goal));
        when(taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(20L, 1L)).thenReturn(List.of(existingTask));

        assertThatThrownBy(() -> service.updateStep(20L, requestFrom(step)))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("earlier than one of its tasks' due date");
    }

    @Test
    void stepOnOrAfterTaskDueDateSucceeds() {
        Goal goal = goal(10L, dream(1L, visionArea(1L)), WorkStatus.NOT_STARTED, BigDecimal.ZERO, false);
        VisionStep step = step(20L, goal, WorkStatus.IN_PROGRESS, BigDecimal.ZERO, false, false);
        step.setTargetDate(java.time.LocalDate.of(2026, 6, 1));
        TaskItem existingTask = task(30L, step, WorkStatus.IN_PROGRESS, BigDecimal.ZERO);
        existingTask.setDueDate(java.time.LocalDate.of(2026, 6, 1));
        when(visionStepRepository.findById(20L)).thenReturn(Optional.of(step));
        when(goalRepository.findById(10L)).thenReturn(Optional.of(goal));
        lenient().when(taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(20L, 1L)).thenReturn(List.of(existingTask));
        lenient().when(visionStepRepository.rollUpForGoal(10L, 1L)).thenAnswer(invocation -> Rollups.ofSteps(List.of(step)));

        service.updateStep(20L, requestFrom(step));

        assertThat(step.getTargetDate()).isEqualTo(java.time.LocalDate.of(2026, 6, 1));
    }

    @Test
    void archivingStepCascadesToTasksAndRecalculatesParentGoal() {
        Goal goal = goal(10L, dream(1L, visionArea(1L)), WorkStatus.IN_PROGRESS, BigDecimal.valueOf(50), false);
        VisionStep step = step(20L, goal, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(50), false, false);
        VisionStep otherStep = step(21L, goal, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(20), false, false);
        TaskItem task = task(30L, step, WorkStatus.IN_PROGRESS, BigDecimal.valueOf(50));

        when(visionStepRepository.findById(20L)).thenReturn(Optional.of(step));
        when(taskItemRepository.findByStep_IdAndUser_Id(20L, 1L)).thenReturn(List.of(task));
        when(visionStepRepository.rollUpForGoal(10L, 1L)).thenAnswer(invocation -> Rollups.ofSteps(List.of(otherStep)));

        service.archiveStep(20L);

        assertThat(step.isArchived()).isTrue();
        assertThat(task.isArchived()).isTrue();
        assertThat(goal.getProgressPercent()).isEqualByComparingTo("20.00");
    }
}
