package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.findAllForUser;
import static com.visionmapping.service.support.ServiceSupport.nextCode;
import static com.visionmapping.service.support.ServiceSupport.requireArchived;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.request.DreamCommitmentRequest;
import com.visionmapping.dto.request.DreamRequest;
import com.visionmapping.dto.response.ArchiveImpactResponse;
import com.visionmapping.dto.response.RestoreImpactResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.repository.LatestDate;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.ScheduleOverrun;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.ArchiveCascade;
import com.visionmapping.service.support.ArchiveRestorer;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.PermanentDeleteCascade;
import com.visionmapping.service.support.PlanDates;
import java.time.Clock;
import java.time.Instant;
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
 * Meaningful future outcomes under a vision area. Archiving a dream marks it
 * ARCHIVED and cascades down to its goals, steps, and tasks.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DreamService {

    private final EntityLookup lookup;
    private final ArchiveCascade archiveCascade;
    private final ArchiveRestorer archiveRestorer;
    private final PermanentDeleteCascade permanentDeleteCascade;
    private final VisionMappingMapper mapper;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final PartnerRepository partnerRepository;
    private final Clock clock;

    @Cacheable(CacheConfig.DREAM_LIST_CACHE)
    @Transactional(readOnly = true)
    public List<DreamResponse> listDreams(ArchiveFilter archiveFilter) {
        Long userId = lookup.userId();
        return toResponses(userId, findAllForUser(dreamRepository, userId, archiveFilter));
    }

    /** CLAUDE.md Core Business Rule 1: the new record belongs to one vision area, which must be the caller's own. */
    public DreamResponse createDream(DreamRequest request) {
        requireWhy(request, null);
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.targetDate());
        AppUser user = lookup.currentUser();
        VisionArea visionArea = lookup.visionArea(request.visionAreaId());
        Dream entity = Dream.builder()
                .code(nextCode("D", lookup.codesForNewRecord(user.getId(), dreamRepository::findCodesByUserId)))
                .user(user)
                .visionArea(visionArea)
                .title(request.title())
                .description(request.description())
                .whyImportant(request.whyImportant())
                .successDefinition(request.successDefinition())
                .dreamType(request.dreamType())
                .priority(request.priority())
                .letterRank(request.letterRank())
                .startDate(request.startDate())
                .targetDate(request.targetDate())
                .status(request.status())
                .moonshot(request.moonshot())
                .moonshotVision(request.moonshotVision())
                .imageUrl(request.imageUrl())
                .scheduleMode(request.scheduleMode())
                .decisionSkippedResearch(request.decisionSkippedResearch())
                .decisionAssumedNoChange(request.decisionAssumedNoChange())
                .decisionTrustedUnverifiedClaim(request.decisionTrustedUnverifiedClaim())
                .decisionJudgedByAppearance(request.decisionJudgedByAppearance())
                .decisionUnderTimePressure(request.decisionUnderTimePressure())
                .decisionNoOutsideInput(request.decisionNoOutsideInput())
                .decisionChasedEasyReward(request.decisionChasedEasyReward())
                .decisionDismissedDisagreeingAdvice(request.decisionDismissedDisagreeingAdvice())
                .sortOrder(Math.toIntExact(dreamRepository.countByVisionArea_IdAndUser_IdAndArchivedFalse(visionArea.getId(), user.getId())))
                .build();
        validateDecisionGate(entity);
        // V66 (D-66-3): the first active dream becomes the current dream when there is none yet.
        if (entity.getStatus() == DreamStatus.ACTIVE
                && dreamRepository.findFirstByUser_IdAndCurrentTrueAndArchivedFalse(user.getId()).isEmpty()) {
            entity.setCurrent(true);
        }
        return toResponse(dreamRepository.save(entity));
    }

    /**
     * V66 (D-66-3, GS-FR-04, BR-06): marks this dream as the current dream and
     * moves the mark off any other. No dream's status changes.
     */
    public DreamResponse markCurrent(Long id) {
        Dream entity = lookup.dream(id);
        if (entity.isArchived()) {
            throw new BusinessRuleException("Restore this dream before you make it your current dream.");
        }
        if (entity.getWhyImportant() == null || entity.getWhyImportant().isBlank()) {
            throw new BusinessRuleException(WHY_NEEDED);
        }
        dreamRepository.findByUser_IdAndCurrentTrue(entity.getUser().getId()).stream()
                .filter(other -> !other.getId().equals(entity.getId()))
                .forEach(other -> other.setCurrent(false));
        entity.setCurrent(true);
        return toResponse(entity);
    }

    static final String WHY_NEEDED =
            "Please write why this dream matters to you. That reason is what keeps you going when it gets hard.";

    /**
     * V66 (GS-FR-03): a dream you act on needs a reason. A quick Idea may wait
     * for one (D-66-1 keeps idea capture); a saved reason cannot be cleared, and
     * an Idea cannot become Active, Paused or Completed without one.
     */
    private static void requireWhy(DreamRequest request, @Nullable Dream before) {
        if (request.whyImportant() != null && !request.whyImportant().isBlank()) {
            return;
        }
        boolean hadWhy = before != null && before.getWhyImportant() != null && !before.getWhyImportant().isBlank();
        boolean leavesIdea = request.status() != DreamStatus.IDEA && (before == null || before.getStatus() == DreamStatus.IDEA);
        if (hadWhy || leavesIdea) {
            throw new BusinessRuleException(WHY_NEEDED);
        }
    }

    // Drag-and-drop reorder: orderedDreamIds must be exactly this vision
    // area's current non-archived dreams, just reshuffled — otherwise a
    // stray or missing id would silently orphan a dream's position.
    public void reorderDreams(Long visionAreaId, List<Long> orderedDreamIds) {
        VisionArea visionArea = lookup.visionArea(visionAreaId);
        List<Dream> siblings = dreamRepository.findByVisionArea_IdAndUser_IdAndArchivedFalse(visionArea.getId(), lookup.userId());
        Map<Long, Dream> byId = siblings.stream().collect(Collectors.toMap(Dream::getId, dream -> dream));
        if (orderedDreamIds.size() != siblings.size() || !byId.keySet().containsAll(orderedDreamIds)) {
            throw new BusinessRuleException("The given order must include exactly this vision area's current dreams.");
        }
        for (int index = 0; index < orderedDreamIds.size(); index++) {
            byId.get(orderedDreamIds.get(index)).setSortOrder(index);
        }
    }

    @Cacheable(CacheConfig.DREAM_CACHE)
    @Transactional(readOnly = true)
    public DreamResponse getDream(Long id) {
        return toResponse(lookup.dream(id));
    }

    /** FR-59.4: backs the completion-time contribution nudge — never gates anything (BR-48). */
    @Transactional(readOnly = true)
    public boolean hasLinkedPartner(Long id) {
        Dream entity = lookup.dream(id);
        return partnerRepository.existsAnyPartnerForDream(entity.getUser().getId(), entity.getId());
    }

    public DreamResponse updateDream(Long id, DreamRequest request) {
        Dream entity = lookup.dream(id);
        requireWhy(request, entity);
        PlanDates.requireStartNotAfterTarget(request.startDate(), request.targetDate());
        entity.setVisionArea(lookup.visionArea(request.visionAreaId()));
        entity.setStartDate(request.startDate());
        entity.setTitle(request.title());
        entity.setDescription(request.description());
        entity.setWhyImportant(request.whyImportant());
        entity.setSuccessDefinition(request.successDefinition());
        entity.setDreamType(request.dreamType());
        entity.setPriority(request.priority());
        entity.setLetterRank(request.letterRank());
        entity.setTargetDate(request.targetDate());
        entity.changeStatus(request.status());
        entity.setMoonshot(request.moonshot());
        entity.setMoonshotVision(request.moonshotVision());
        entity.setImageUrl(request.imageUrl());
        entity.setScheduleMode(request.scheduleMode());
        entity.setDecisionSkippedResearch(request.decisionSkippedResearch());
        entity.setDecisionAssumedNoChange(request.decisionAssumedNoChange());
        entity.setDecisionTrustedUnverifiedClaim(request.decisionTrustedUnverifiedClaim());
        entity.setDecisionJudgedByAppearance(request.decisionJudgedByAppearance());
        entity.setDecisionUnderTimePressure(request.decisionUnderTimePressure());
        entity.setDecisionNoOutsideInput(request.decisionNoOutsideInput());
        entity.setDecisionChasedEasyReward(request.decisionChasedEasyReward());
        entity.setDecisionDismissedDisagreeingAdvice(request.decisionDismissedDisagreeingAdvice());
        validateScheduleCascade(entity);
        validateDecisionGate(entity);
        return toResponse(entity);
    }

    /**
     * V11 (PB-FR-10): one clarifying answer saved into the dream, only when the
     * participant chooses it. A new target date follows the same rule as the
     * dream form (not before a goal's date for a bottom-up dream).
     */
    public DreamResponse saveClarifiedField(Long id, String field, String value) {
        Dream entity = lookup.dream(id);
        String text = value.trim();
        switch (field) {
            case "TITLE" -> {
                if (text.length() > 220) {
                    throw new BusinessRuleException("A dream title can be up to 220 characters.");
                }
                entity.setTitle(text);
            }
            case "WHY_IMPORTANT" -> entity.setWhyImportant(text);
            case "SUCCESS_DEFINITION" -> entity.setSuccessDefinition(text);
            case "TARGET_DATE" -> {
                try {
                    entity.setTargetDate(LocalDate.parse(text));
                } catch (java.time.format.DateTimeParseException exception) {
                    throw new BusinessRuleException("Pick a target date.");
                }
                validateScheduleCascade(entity);
            }
            default -> throw new BusinessRuleException("This answer cannot be saved to the dream.");
        }
        return toResponse(entity);
    }

    /**
     * V38.6: the progress typed for a dream. V38.13: a dream with active goals
     * keeps it as a custom progress used instead of the goals' average.
     */
    public DreamResponse updateDreamProgress(Long id, java.math.BigDecimal percent) {
        Dream entity = lookup.dream(id);
        boolean hasGoals = goalRepository.countByDream_IdAndUser_IdAndArchivedFalse(entity.getId(), entity.getUser().getId()) > 0;
        entity.typeProgress(percent.setScale(2, java.math.RoundingMode.HALF_UP), hasGoals);
        return toResponse(entity);
    }

    /** V38.13: removes a dream's custom progress, so it shows its goals' average again. */
    public DreamResponse clearDreamCustomProgress(Long id) {
        Dream entity = lookup.dream(id);
        entity.clearCustomProgress();
        return toResponse(entity);
    }

    public DreamResponse updateDreamStatus(Long id, DreamStatus status) {
        Dream entity = lookup.dream(id);
        // V66 (GS-FR-03): an Idea leaves the Idea status only with a reason.
        if (entity.getStatus() == DreamStatus.IDEA && status != DreamStatus.IDEA
                && (entity.getWhyImportant() == null || entity.getWhyImportant().isBlank())) {
            throw new BusinessRuleException(WHY_NEEDED);
        }
        entity.changeStatus(status);
        validateDecisionGate(entity);
        return toResponse(entity);
    }

    /**
     * FR-69: the signed, dated decision to start. It rests on a written reason,
     * so the dream needs its whyImportant first. An Idea becomes Active through
     * the same decision gate as any other activation; a dream in any other
     * status keeps it. Signing again replaces the earlier commitment.
     */
    public DreamResponse commitToDream(Long id, DreamCommitmentRequest request) {
        Dream entity = lookup.dream(id);
        if (entity.getWhyImportant() == null || entity.getWhyImportant().isBlank()) {
            throw new BusinessRuleException("Write why this dream matters to you before committing to it.");
        }
        entity.setCommitmentSignedName(request.signedName());
        entity.setCommitmentStartDate(request.startDate());
        entity.setCommitmentFirstAction(request.firstAction());
        entity.setCommittedAt(Instant.now(clock));
        if (entity.getStatus() == DreamStatus.IDEA) {
            entity.changeStatus(DreamStatus.ACTIVE);
            validateDecisionGate(entity);
        }
        return toResponse(entity);
    }

    public void archiveDream(Long id) {
        archiveDream(id, null);
    }

    /** V29 AR-FR-04, AR-FR-05: archives with an optional reason, copied to what the cascade newly archives. */
    public void archiveDream(Long id, @Nullable String reason) {
        archiveCascade.archiveDream(lookup.dream(id), reason);
    }

    @Transactional(readOnly = true)
    public ArchiveImpactResponse dreamArchiveImpact(Long id) {
        return archiveCascade.impactOfDream(lookup.dream(id));
    }

    public void restoreDream(Long id) {
        restoreDream(id, false);
    }

    /** V102 (FR-102-02): brings back what was archived with it; {@code includeBelow} also what else is archived under it. */
    public void restoreDream(Long id, boolean includeBelow) {
        archiveRestorer.restore(ArchivedKind.DREAM, id, includeBelow);
    }

    /** V102: what restoring it would bring back, and what would stay archived. */
    @Transactional(readOnly = true)
    public RestoreImpactResponse dreamRestoreImpact(Long id) {
        return archiveRestorer.impact(ArchivedKind.DREAM, id);
    }

    public void permanentlyDeleteDream(Long id) {
        Dream dream = lookup.dream(id);
        requireArchived(dream.isArchived(), "Dream");
        permanentDeleteCascade.deleteDream(dream);
    }

    // FR-51: the latest targetDate among this dream's own non-archived goals
    // that actually have one set (a goal with no date yet never counts).
    private LocalDate latestActiveGoalDate(Dream dream) {
        return goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), dream.getUser().getId()).stream()
                .map(Goal::getTargetDate)
                .filter(Objects::nonNull)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    // BR-40: unless TOP_DOWN_FIXED, a dream's target date must not precede
    // its latest active goal's target date. Only runs where targetDate is
    // actually set on both sides — a blank date on either side skips the
    // check rather than forcing one in.
    private void validateScheduleCascade(Dream dream) {
        if (dream.getTargetDate() == null || dream.getScheduleMode() != ScheduleMode.BOTTOM_UP) {
            return;
        }
        LocalDate latestGoalDate = latestActiveGoalDate(dream);
        if (latestGoalDate != null && dream.getTargetDate().isBefore(latestGoalDate)) {
            throw new BusinessRuleException(
                    "This dream's target date (%s) is earlier than one of its goals' target date (%s). Move the dream's date later, adjust the goal, or switch this dream to a fixed top-down deadline."
                            .formatted(dream.getTargetDate(), latestGoalDate));
        }
    }

    /**
     * BR-44 / FR-55: a Moonshot dream with High/Critical priority needs one
     * of two gates cleared before it can be Active — either the eight-item
     * checklist fully answered (Gate A), or at least two Advisor/Mentor
     * partners linked to the dream or one of its goals (Gate B). Applies
     * whenever the entity's status is *becoming* ACTIVE (create or update),
     * not only on a literal Idea→Active transition — this closes the
     * loophole of creating the dream directly as Active, and mirrors
     * {@code PartnerService.prepareForActive}'s "check the entity's
     * current state" shape. Once cleared, {@code decisionGateClearedAt}
     * makes the gate permanently one-time for this dream (FR-55.4).
     */
    public void validateDecisionGate(Dream entity) {
        boolean needsGate = entity.getStatus() == DreamStatus.ACTIVE
                && entity.isMoonshot()
                && (entity.getPriority() == Priority.HIGH || entity.getPriority() == Priority.CRITICAL)
                && entity.getDecisionGateClearedAt() == null;
        if (!needsGate) {
            return;
        }
        if (!checklistComplete(entity) && !hasTwoCounselors(entity)) {
            throw new BusinessRuleException(
                    "This is a high-priority moonshot dream. Before moving it to Active, either complete the eight-item decision checklist, or link at least two Advisor/Mentor partners to it (directly or via a goal).");
        }
        entity.setDecisionGateClearedAt(Instant.now(clock));
    }

    private boolean checklistComplete(Dream entity) {
        return entity.getDecisionSkippedResearch() != null
                && entity.getDecisionAssumedNoChange() != null
                && entity.getDecisionTrustedUnverifiedClaim() != null
                && entity.getDecisionJudgedByAppearance() != null
                && entity.getDecisionUnderTimePressure() != null
                && entity.getDecisionNoOutsideInput() != null
                && entity.getDecisionChasedEasyReward() != null
                && entity.getDecisionDismissedDisagreeingAdvice() != null;
    }

    private boolean hasTwoCounselors(Dream entity) {
        // A brand-new dream (no id yet, mid-createDream) cannot already have
        // a partner linked to it, so there is nothing to query.
        if (entity.getId() == null) {
            return false;
        }
        List<Partner> counselors = partnerRepository.findCounselorsForDream(entity.getUser().getId(), entity.getId(),
                List.of(PartnerSupportType.ADVISOR, PartnerSupportType.MENTOR));
        return counselors.size() >= 2;
    }

    // FR-51: overrun is informational only — true when TOP_DOWN_FIXED lets a
    // parent date stand even though a child's date now runs past it.
    DreamResponse toResponse(Dream entity) {
        return toResponse(entity, latestActiveGoalDate(entity));
    }

    /** V130 (FR-130-05): the same answers as {@link #toResponse(Dream)}, with one query for the whole list. */
    private List<DreamResponse> toResponses(Long userId, List<Dream> entities) {
        if (entities.isEmpty()) {
            return List.of();
        }
        Map<Long, LocalDate> latest = new HashMap<>();
        for (LatestDate row : goalRepository.latestActiveTargetDates(userId, entities.stream().map(Dream::getId).toList())) {
            latest.put(row.parentId(), row.latest());
        }
        return entities.stream().map(entity -> toResponse(entity, latest.get(entity.getId()))).toList();
    }

    private DreamResponse toResponse(Dream entity, LocalDate latestGoalDate) {
        boolean overrun = entity.getScheduleMode() == ScheduleMode.TOP_DOWN_FIXED
                && entity.getTargetDate() != null && latestGoalDate != null
                && entity.getTargetDate().isBefore(latestGoalDate);
        return mapper.toResponse(entity, overrun
                ? ScheduleOverrun.because("A goal's target date (%s) is after this dream's fixed target date (%s)."
                        .formatted(latestGoalDate, entity.getTargetDate()))
                : ScheduleOverrun.NONE);
    }
}
