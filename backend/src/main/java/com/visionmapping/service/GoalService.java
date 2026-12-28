package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.findAllForUser;
import static com.visionmapping.service.support.ServiceSupport.nextCode;
import static com.visionmapping.service.support.ServiceSupport.requireArchived;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.response.ArchiveImpactResponse;
import com.visionmapping.dto.response.RestoreImpactResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.repository.LatestDate;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.ScheduleOverrun;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.ArchiveCascade;
import com.visionmapping.service.support.ArchiveRestorer;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ObstacleAnchorSync;
import com.visionmapping.service.support.PermanentDeleteCascade;
import com.visionmapping.service.support.PlanDates;
import com.visionmapping.service.support.ProgressOverride;
import com.visionmapping.service.support.SiblingPlaces;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.HashMap;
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
 * The major results of a dream, including the moonshot flag. A goal cannot be
 * marked complete until every step is complete unless the caller overrides.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class GoalService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final EntityLookup lookup;
    private final ArchiveCascade archiveCascade;
    private final ArchiveRestorer archiveRestorer;
    private final PermanentDeleteCascade permanentDeleteCascade;
    private final VisionMappingMapper mapper;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final PartnerRepository partnerRepository;
    private final ObstacleAnchorSync obstacleAnchorSync;
    private final com.visionmapping.service.support.ProgressCalculator progressCalculator;

    @Cacheable(CacheConfig.GOAL_LIST_CACHE)
    @Transactional(readOnly = true)
    public List<GoalResponse> listGoals(ArchiveFilter archiveFilter) {
        Long userId = lookup.userId();
        return toResponses(userId, findAllForUser(goalRepository, userId, archiveFilter));
    }

    /** CLAUDE.md Core Business Rule 2: the new record belongs to one dream, which must be the caller's own. */
    public GoalResponse createGoal(GoalRequest request) {
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.targetDate());
        AppUser user = lookup.currentUser();
        Dream dream = lookup.dream(request.dreamId());
        Goal entity = Goal.builder()
                .code(nextCode("G", lookup.codesForNewRecord(user.getId(), goalRepository::findCodesByUserId)))
                .user(user)
                .dream(dream)
                .title(request.title())
                .description(request.description())
                .successCriteria(request.successCriteria())
                .priority(request.priority())
                .letterRank(request.letterRank())
                .startDate(request.startDate())
                .targetDate(request.targetDate())
                .status(request.status())
                .progressPercent(ZERO)
                .manualProgressOverride(false)
                .moonshot(request.moonshot())
                .moonshotVision(request.moonshotVision())
                .scheduleMode(request.scheduleMode())
                .sortOrder(Math.toIntExact(goalRepository.countByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), user.getId())))
                // V66 (D-66-7): the dream's area unless another is chosen.
                .visionArea(request.visionAreaId() == null || request.visionAreaId() == 0 ? dream.getVisionArea()
                        : lookup.visionArea(request.visionAreaId()))
                .build();
        return toResponse(goalRepository.save(entity));
    }

    @Cacheable(CacheConfig.GOAL_CACHE)
    @Transactional(readOnly = true)
    public GoalResponse getGoal(Long id) {
        return toResponse(lookup.goal(id));
    }

    /** FR-59.4: backs the completion-time contribution nudge — never gates anything (BR-48). */
    @Transactional(readOnly = true)
    public boolean hasLinkedPartner(Long id) {
        Goal entity = lookup.goal(id);
        return partnerRepository.existsByUser_IdAndRelatedGoal_IdAndArchivedFalse(entity.getUser().getId(), entity.getId());
    }

    public GoalResponse updateGoal(Long id, GoalRequest request) {
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.targetDate());
        Goal entity = lookup.goal(id);
        Long oldDreamId = entity.getDream().getId();
        entity.setStartDate(request.startDate());
        Dream dream = lookup.dream(request.dreamId());
        if (!oldDreamId.equals(dream.getId())) {
            // V115 (FR-115-04): under another dream it goes to the end.
            entity.setSortOrder(SiblingPlaces.endOfDream(goalRepository, dream));
        }
        entity.setDream(dream);
        entity.setTitle(request.title());
        entity.setDescription(request.description());
        entity.setSuccessCriteria(request.successCriteria());
        entity.setPriority(request.priority());
        entity.setLetterRank(request.letterRank());
        entity.setTargetDate(request.targetDate());
        entity.changeStatus(request.status());
        entity.setMoonshot(request.moonshot());
        entity.setMoonshotVision(request.moonshotVision());
        entity.setScheduleMode(request.scheduleMode());
        if (request.visionAreaId() != null) {
            entity.setVisionArea(request.visionAreaId() == 0 ? null : lookup.visionArea(request.visionAreaId()));
        }
        validateGoalCompletion(entity, ProgressOverride.NONE);
        validateScheduleCascade(entity);
        if (!oldDreamId.equals(entity.getDream().getId())) {
            obstacleAnchorSync.afterGoalMoved(entity);
        }
        return toResponse(entity);
    }

    /**
     * V38.6: the progress typed for a goal. V38.13: a goal with active steps
     * keeps it as a custom progress until the custom value is removed.
     */
    public GoalResponse updateGoalProgress(Long id, java.math.BigDecimal percent) {
        Goal entity = lookup.goal(id);
        boolean hasSteps = visionStepRepository.countByGoal_IdAndUser_IdAndArchivedFalse(entity.getId(), entity.getUser().getId()) > 0;
        entity.typeProgress(percent.setScale(2, java.math.RoundingMode.HALF_UP), hasSteps);
        return toResponse(entity);
    }

    /** V38.13: removes a goal's custom progress, so it follows its steps again. */
    public GoalResponse clearGoalCustomProgress(Long id) {
        Goal entity = lookup.goal(id);
        entity.clearCustomProgress();
        progressCalculator.recalculateGoal(entity);
        return toResponse(entity);
    }

    /** For an import: the workbook says that the goal is Completed, whatever is still open under it. */
    public void keepCompleted(Long id) {
        lookup.goal(id).changeStatus(WorkStatus.COMPLETED);
    }

    public GoalResponse updateGoalStatus(Long id, WorkStatus status, ProgressOverride override) {
        Goal entity = lookup.goal(id);
        entity.changeStatus(status);
        validateGoalCompletion(entity, override);
        if (override.isManual()) {
            entity.setManualProgressOverride(true);
        }
        return toResponse(entity);
    }

    // Vision Map drag-and-drop: orderedGoalIds must be exactly this dream's
    // current non-archived goals, just reshuffled — otherwise a stray or
    // missing id would silently orphan a goal's position.
    public void reorderGoals(Long dreamId, List<Long> orderedGoalIds) {
        Dream dream = lookup.dream(dreamId);
        List<Goal> siblings = goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), lookup.userId());
        Map<Long, Goal> byId = siblings.stream().collect(Collectors.toMap(Goal::getId, goal -> goal));
        if (orderedGoalIds.size() != siblings.size() || !byId.keySet().containsAll(orderedGoalIds)) {
            throw new BusinessRuleException("The given order must include exactly this dream's current goals.");
        }
        for (int index = 0; index < orderedGoalIds.size(); index++) {
            byId.get(orderedGoalIds.get(index)).setSortOrder(index);
        }
    }

    /**
     * V58 (FR-58-11): goals added from Build my plan come after this dream's
     * other goals, in the order chosen in the draft. The other goals keep their
     * order (sort order, then creation), now written out, so every list agrees.
     */
    public void placeNewGoalsLast(Long dreamId, List<Long> newGoalIds) {
        if (newGoalIds.isEmpty()) {
            return;
        }
        Dream dream = lookup.dream(dreamId);
        List<Goal> siblings = goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), lookup.userId());
        Map<Long, Goal> byId = siblings.stream().collect(Collectors.toMap(Goal::getId, goal -> goal));
        List<Goal> ordered = new java.util.ArrayList<>(siblings.stream()
                .filter(goal -> !newGoalIds.contains(goal.getId()))
                .sorted(BY_ORDER)
                .toList());
        newGoalIds.stream().map(byId::get).filter(java.util.Objects::nonNull).forEach(ordered::add);
        for (int index = 0; index < ordered.size(); index++) {
            ordered.get(index).setSortOrder(index);
        }
    }

    /** V58 (FR-58-11): the one goal order: sort order (unset last), then creation. */
    public static final java.util.Comparator<Goal> BY_ORDER = java.util.Comparator
            .comparing((Goal goal) -> goal.getSortOrder() == null ? Integer.MAX_VALUE : goal.getSortOrder())
            .thenComparing(Goal::getId);

    /** V115: only for undoing a move made through Claude. */
    public void putBackPlace(Long id, @Nullable Integer place) {
        lookup.goal(id).setSortOrder(place);
    }

    public void archiveGoal(Long id) {
        archiveGoal(id, null);
    }

    /** V29 AR-FR-04, AR-FR-05: archives with an optional reason, copied to what the cascade newly archives. */
    public void archiveGoal(Long id, @Nullable String reason) {
        archiveCascade.archiveGoal(lookup.goal(id), reason);
    }

    @Transactional(readOnly = true)
    public ArchiveImpactResponse goalArchiveImpact(Long id) {
        return archiveCascade.impactOfGoal(lookup.goal(id));
    }

    public void restoreGoal(Long id) {
        restoreGoal(id, false);
    }

    /** V102 (FR-102-02): brings back what was archived with it; {@code includeBelow} also what else is archived under it. */
    public void restoreGoal(Long id, boolean includeBelow) {
        archiveRestorer.restore(ArchivedKind.GOAL, id, includeBelow);
    }

    /** V102: what restoring it would bring back, and what would stay archived. */
    @Transactional(readOnly = true)
    public RestoreImpactResponse goalRestoreImpact(Long id) {
        return archiveRestorer.impact(ArchivedKind.GOAL, id);
    }

    public void permanentlyDeleteGoal(Long id) {
        Goal goal = lookup.goal(id);
        requireArchived(goal.isArchived(), "Goal");
        permanentDeleteCascade.deleteGoal(goal);
    }

    /** CLAUDE.md Core Business Rule 8: Completed only when every step is, unless the participant overrides. */
    private void validateGoalCompletion(Goal goal, ProgressOverride override) {
        if (goal.getStatus() != WorkStatus.COMPLETED || override.isManual()) {
            return;
        }
        boolean allStepsComplete = visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), goal.getUser().getId()).stream()
                .allMatch(step -> step.getStatus() == WorkStatus.COMPLETED);
        if (!allStepsComplete) {
            throw new BusinessRuleException("A goal cannot be completed until all steps are completed, unless manualOverride is true.");
        }
    }

    // FR-51: the latest targetDate among this goal's own non-archived steps
    // that actually have one set (a step with no date yet never counts).
    private LocalDate latestActiveStepDate(Goal goal) {
        return visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), goal.getUser().getId()).stream()
                .map(VisionStep::getTargetDate)
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    // BR-40: unless TOP_DOWN_FIXED, a goal's target date must not precede
    // its latest active step's target date.
    private void validateScheduleCascade(Goal goal) {
        if (goal.getTargetDate() == null || goal.getScheduleMode() != ScheduleMode.BOTTOM_UP) {
            return;
        }
        LocalDate latestStepDate = latestActiveStepDate(goal);
        if (latestStepDate != null && goal.getTargetDate().isBefore(latestStepDate)) {
            throw new BusinessRuleException(
                    "This goal's target date (%s) is earlier than one of its steps' target date (%s). Move the goal's date later, adjust the step, or switch this goal to a fixed top-down deadline."
                            .formatted(goal.getTargetDate(), latestStepDate));
        }
    }

    // FR-51: overrun is informational only — true when TOP_DOWN_FIXED lets a
    // parent date stand even though a child's date now runs past it.
    GoalResponse toResponse(Goal entity) {
        return toResponse(entity, latestActiveStepDate(entity));
    }

    /** V130 (FR-130-05): the same answers as {@link #toResponse(Goal)}, with one query for the whole list. */
    private List<GoalResponse> toResponses(Long userId, List<Goal> entities) {
        if (entities.isEmpty()) {
            return List.of();
        }
        Map<Long, LocalDate> latest = new HashMap<>();
        for (LatestDate row : visionStepRepository.latestActiveTargetDates(userId, entities.stream().map(Goal::getId).toList())) {
            latest.put(row.parentId(), row.latest());
        }
        return entities.stream().map(entity -> toResponse(entity, latest.get(entity.getId()))).toList();
    }

    private GoalResponse toResponse(Goal entity, LocalDate latestStepDate) {
        boolean overrun = entity.getScheduleMode() == ScheduleMode.TOP_DOWN_FIXED
                && entity.getTargetDate() != null && latestStepDate != null
                && entity.getTargetDate().isBefore(latestStepDate);
        return mapper.toResponse(entity, overrun
                ? ScheduleOverrun.because("A step's target date (%s) is after this goal's fixed target date (%s)."
                        .formatted(latestStepDate, entity.getTargetDate()))
                : ScheduleOverrun.NONE);
    }
}
