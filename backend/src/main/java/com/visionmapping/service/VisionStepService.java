package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.findAllForUser;
import static com.visionmapping.service.support.ServiceSupport.nextCode;
import static com.visionmapping.service.support.ServiceSupport.requireArchived;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.ArchiveImpactResponse;
import com.visionmapping.dto.response.RestoreImpactResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.ArchiveCascade;
import com.visionmapping.service.support.ArchiveRestorer;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ObstacleAnchorSync;
import com.visionmapping.service.support.PermanentDeleteCascade;
import com.visionmapping.service.support.PlanDates;
import com.visionmapping.service.support.ProgressCalculator;
import com.visionmapping.service.support.ProgressOverride;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The action stages of a goal. A complex step must own at least one task before
 * it can be completed; every change rolls progress up into its goal.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class VisionStepService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final EntityLookup lookup;
    private final ProgressCalculator progress;
    private final ArchiveCascade archiveCascade;
    private final ArchiveRestorer archiveRestorer;
    private final PermanentDeleteCascade permanentDeleteCascade;
    private final VisionMappingMapper mapper;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final Clock personClock;
    private final ObstacleAnchorSync obstacleAnchorSync;

    @Cacheable(CacheConfig.STEP_LIST_CACHE)
    @Transactional(readOnly = true)
    public List<VisionStepResponse> listSteps(ArchiveFilter archiveFilter) {
        return findAllForUser(visionStepRepository, lookup.userId(), archiveFilter).stream()
                .map(mapper::toResponse)
                .toList();
    }

    /** CLAUDE.md Core Business Rule 3: the new record belongs to one goal, which must be the caller's own. */
    public VisionStepResponse createStep(VisionStepRequest request) {
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.targetDate());
        AppUser user = lookup.currentUser();
        Goal goal = lookup.goal(request.goalId());
        VisionStep entity = VisionStep.builder()
                .code(nextCode("S", lookup.codesForNewRecord(user.getId(), visionStepRepository::findCodesByUserId)))
                .user(user)
                .goal(goal)
                .title(request.title())
                .description(request.description())
                // Only the Excel import omits it: an older workbook has no Owner column.
                .owner(request.owner() != null ? request.owner() : user.getFullName())
                .sequenceNumber(request.sequenceNumber())
                .complex(request.complex())
                .priority(request.priority())
                .startDate(request.startDate())
                .targetDate(request.targetDate())
                .status(request.status())
                .resources(blankToNull(request.resources()))
                .estimatedHours(request.estimatedHours())
                .gapKind(gapKindOf(request.gapKind()))
                .progressPercent(ZERO)
                .manualProgressOverride(false)
                .build();
        // V52: a step created as Completed is stamped as done now.
        entity.changeStatus(request.status(), personClock);
        entity.setStartsAfter(startsAfter(request.startsAfterStepId(), goal, null));
        VisionStep saved = visionStepRepository.save(entity);
        progress.recalculateGoalAfterOpening(goal, isOpen(saved) ? 1 : 0);
        return mapper.toResponse(saved);
    }

    private static boolean isOpen(VisionStep step) {
        return !step.isArchived() && step.getStatus() != WorkStatus.COMPLETED;
    }

    @Cacheable(CacheConfig.STEP_CACHE)
    @Transactional(readOnly = true)
    public VisionStepResponse getStep(Long id) {
        return mapper.toResponse(lookup.step(id));
    }

    public VisionStepResponse updateStep(Long id, VisionStepRequest request) {
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.targetDate());
        VisionStep entity = lookup.step(id);
        Goal oldGoal = entity.getGoal();
        WorkStatus statusBefore = entity.getStatus();
        entity.setStartDate(request.startDate());
        entity.setGoal(lookup.goal(request.goalId()));
        entity.setTitle(request.title());
        entity.setDescription(request.description());
        entity.setOwner(request.owner());
        entity.setSequenceNumber(request.sequenceNumber());
        entity.setComplex(request.complex());
        entity.setPriority(request.priority());
        // AI-FR-11: moving an overdue, unfinished step to a new date counts as a slip.
        LocalDate today = LocalDate.now(personClock);
        if (entity.getTargetDate() != null && entity.getTargetDate().isBefore(today)
                && entity.getStatus() != WorkStatus.COMPLETED
                && request.targetDate() != null && !request.targetDate().equals(entity.getTargetDate())) {
            entity.setOverdueReschedules(entity.getOverdueReschedules() + 1);
        }
        entity.setTargetDate(request.targetDate());
        entity.changeStatus(request.status(), personClock);
        if (request.resources() != null) {
            entity.setResources(blankToNull(request.resources()));
        }
        if (request.estimatedHours() != null) {
            entity.setEstimatedHours(request.estimatedHours());
        }
        if (request.gapKind() != null) {
            entity.setGapKind(gapKindOf(request.gapKind()));
        }
        if (request.startsAfterStepId() != null) {
            entity.setStartsAfter(request.startsAfterStepId() == 0 ? null
                    : startsAfter(request.startsAfterStepId(), entity.getGoal(), entity.getId()));
        } else if (entity.getStartsAfter() != null && !entity.getStartsAfter().getGoal().getId().equals(entity.getGoal().getId())) {
            // Moved to another goal: the old order no longer applies.
            entity.setStartsAfter(null);
        }
        validateComplexStep(entity);
        validateScheduleCascade(entity);
        boolean arrived = statusBefore == WorkStatus.COMPLETED || !oldGoal.getId().equals(entity.getGoal().getId());
        progress.recalculateGoal(oldGoal);
        progress.recalculateGoalAfterOpening(entity.getGoal(), arrived && isOpen(entity) ? 1 : 0);
        if (!oldGoal.getId().equals(entity.getGoal().getId())) {
            obstacleAnchorSync.afterStepMoved(entity);
        }
        return mapper.toResponse(entity);
    }

    /** V147 (FR-147-14): takes the estimate off a step; a normal save without one keeps it. */
    public VisionStepResponse clearStepEstimate(Long id) {
        VisionStep entity = lookup.step(id);
        entity.setEstimatedHours(null);
        return mapper.toResponse(entity);
    }

    /**
     * V38.6: the progress typed for a step; its goal is worked out again.
     * V38.13: a step with active tasks keeps it as a custom progress.
     */
    public VisionStepResponse updateStepProgress(Long id, java.math.BigDecimal percent) {
        VisionStep entity = lookup.step(id);
        boolean hasTasks = taskItemRepository.countByStep_IdAndUser_IdAndArchivedFalse(entity.getId(), entity.getUser().getId()) > 0;
        entity.typeProgress(percent.setScale(2, java.math.RoundingMode.HALF_UP), hasTasks);
        progress.recalculateGoal(entity.getGoal());
        return mapper.toResponse(entity);
    }

    /** V38.13: removes a step's custom progress, so it follows its tasks again (and its goal with it). */
    public VisionStepResponse clearStepCustomProgress(Long id) {
        VisionStep entity = lookup.step(id);
        entity.clearCustomProgress();
        progress.recalculateStep(entity);
        return mapper.toResponse(entity);
    }

    /**
     * V66 (GS-FR-06, GS-FR-07, BR-07): the backup path, the sign to switch,
     * the path in use and the planned week. Left out keeps what is saved;
     * blank clears. A step without a backup path still saves; it is flagged.
     */
    public VisionStepResponse updateStepPath(Long id, com.visionmapping.dto.request.GrowthRequests.StepPathRequest request) {
        VisionStep entity = lookup.step(id);
        if (request.backupPath() != null) {
            entity.setBackupPath(request.backupPath().isBlank() ? null : request.backupPath().trim());
        }
        if (request.switchTrigger() != null) {
            entity.setSwitchTrigger(request.switchTrigger().isBlank() ? null : request.switchTrigger().trim());
        }
        if (request.plannedWeek() != null) {
            entity.setPlannedWeek(request.plannedWeek().isBlank() ? null
                    : com.visionmapping.service.support.GrowthClock.weekStart(parseWeek(request.plannedWeek())));
        }
        if (request.activePath() != null && !request.activePath().isBlank()) {
            if ("BACKUP".equals(request.activePath()) && !"BACKUP".equals(entity.getActivePath())) {
                entity.setPathSwitchedAt(java.time.Instant.now(personClock));
            }
            entity.setActivePath(request.activePath());
        }
        if ("BACKUP".equals(entity.getActivePath()) && entity.getBackupPath() == null) {
            throw new BusinessRuleException("Write the backup path before you switch to it.");
        }
        return mapper.toResponse(entity);
    }

    private static java.time.LocalDate parseWeek(String text) {
        try {
            return java.time.LocalDate.parse(text);
        } catch (java.time.format.DateTimeParseException invalid) {
            throw new BusinessRuleException("That week is not a real date.");
        }
    }

    public VisionStepResponse updateStepStatus(Long id, WorkStatus status, ProgressOverride override) {
        VisionStep entity = lookup.step(id);
        WorkStatus statusBefore = entity.getStatus();
        entity.changeStatus(status, personClock);
        validateComplexStep(entity);
        if (override.isManual()) {
            entity.setManualProgressOverride(true);
        }
        progress.recalculateGoalAfterOpening(entity.getGoal(), statusBefore == WorkStatus.COMPLETED && isOpen(entity) ? 1 : 0);
        return mapper.toResponse(entity);
    }

    // Vision Map drag-and-drop: orderedStepIds must be exactly this goal's
    // current non-archived steps, just reshuffled — otherwise a stray or
    // missing id would silently orphan a step's position. Reuses
    // sequenceNumber (1-based, matching its existing convention) rather than
    // adding a second order column.
    public void reorderSteps(Long goalId, List<Long> orderedStepIds) {
        Goal goal = lookup.goal(goalId);
        List<VisionStep> siblings = visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), lookup.userId());
        Map<Long, VisionStep> byId = siblings.stream().collect(Collectors.toMap(VisionStep::getId, step -> step));
        if (orderedStepIds.size() != siblings.size() || !byId.keySet().containsAll(orderedStepIds)) {
            throw new BusinessRuleException("The given order must include exactly this goal's current steps.");
        }
        for (int index = 0; index < orderedStepIds.size(); index++) {
            byId.get(orderedStepIds.get(index)).setSequenceNumber(index + 1);
        }
    }

    public void archiveStep(Long id) {
        archiveStep(id, false);
    }

    /**
     * V17 BL-FR-21: archiving a "find help" step may also archive the To
     * Contact partner it created, when the participant asks for that.
     */
    public void archiveStep(Long id, boolean removeCreatedPartner) {
        archiveStep(id, removeCreatedPartner, null);
    }

    /** V29 AR-FR-04, AR-FR-05: archives with an optional reason, copied to what the cascade newly archives. */
    public void archiveStep(Long id, boolean removeCreatedPartner, @Nullable String reason) {
        VisionStep entity = lookup.step(id);
        archiveCascade.archiveStep(entity, reason, removeCreatedPartner);
        progress.refreshAfterArchiveChange(List.of(), List.of(entity.getGoal()));
    }

    @Transactional(readOnly = true)
    public ArchiveImpactResponse stepArchiveImpact(Long id) {
        return archiveCascade.impactOfStep(lookup.step(id));
    }

    public void restoreStep(Long id) {
        restoreStep(id, false);
    }

    /** V102 (FR-102-02): brings back what was archived with it; {@code includeBelow} also what else is archived under it. */
    public void restoreStep(Long id, boolean includeBelow) {
        archiveRestorer.restore(ArchivedKind.STEP, id, includeBelow);
    }

    /** V102: what restoring it would bring back, and what would stay archived. */
    @Transactional(readOnly = true)
    public RestoreImpactResponse stepRestoreImpact(Long id) {
        return archiveRestorer.impact(ArchivedKind.STEP, id);
    }

    public void permanentlyDeleteStep(Long id) {
        VisionStep step = lookup.step(id);
        requireArchived(step.isArchived(), "Step");
        permanentDeleteCascade.deleteStep(step);
    }

    /** V76 (FR-76-17, D-76-5): marks a step complex when it gets tasks, and simple again on Undo. Nothing else changes. */
    public void setComplex(Long stepId, boolean complex) {
        VisionStep step = lookup.step(stepId);
        step.setComplex(complex);
        validateComplexStep(step);
    }

    /** V76 (FR-76-03): sets the step this one starts after, once every step of the goal has been saved. */
    public void setStartsAfter(Long stepId, Long afterId) {
        VisionStep step = lookup.step(stepId);
        step.setStartsAfter(startsAfter(afterId, step.getGoal(), stepId));
    }

    /**
     * V11 (PB-FR-12): the step this one starts after must be the caller's own
     * (another user's answers 404), under the same goal, and not the step itself.
     */
    @Nullable
    private VisionStep startsAfter(@Nullable Long stepId, Goal goal, Long ownId) {
        if (stepId == null || stepId == 0) {
            return null;
        }
        VisionStep earlier = lookup.step(stepId);
        if (!earlier.getGoal().getId().equals(goal.getId()) || earlier.getId().equals(ownId)) {
            throw new BusinessRuleException("A step can only start after another step of the same goal.");
        }
        return earlier;
    }

    /** CLAUDE.md Core Business Rule 7: a complex step cannot be completed before it has at least one task. */
    private void validateComplexStep(VisionStep step) {
        if (step.isComplex() && step.getStatus() == WorkStatus.COMPLETED
                && taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(step.getId(), step.getUser().getId()).isEmpty()) {
            throw new BusinessRuleException("A complex step must have at least one task before it can be completed.");
        }
    }

    // BR-40: a step's target date must not precede its latest active task's
    // due date. Unlike Dream/Goal, a step has no schedule-mode override — the
    // task-to-step boundary is the smallest unit and always enforced.
    private void validateScheduleCascade(VisionStep step) {
        if (step.getTargetDate() == null) {
            return;
        }
        LocalDate latestTaskDueDate = taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(step.getId(), step.getUser().getId()).stream()
                .map(TaskItem::getDueDate)
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .orElse(null);
        if (latestTaskDueDate != null && step.getTargetDate().isBefore(latestTaskDueDate)) {
            throw new BusinessRuleException(
                    "This step's target date (%s) is earlier than one of its tasks' due date (%s). Move the step's date later or adjust the task."
                            .formatted(step.getTargetDate(), latestTaskDueDate));
        }
    }

    /** V17 BL-FR-18: blank means no gap kind; the request pattern has checked the name. */
    @Nullable
    static ObstacleType gapKindOf(@Nullable String value) {
        return value == null || value.isBlank() ? null : ObstacleType.valueOf(value);
    }

    @Nullable
    private static String blankToNull(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
