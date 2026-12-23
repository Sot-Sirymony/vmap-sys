package com.visionmapping.service.ai;

import com.visionmapping.dto.request.AiPlanUndoRequest;
import com.visionmapping.dto.request.ReviewRhythmRequest;
import com.visionmapping.dto.response.AiPlanResponses.PlanAddResult;
import com.visionmapping.dto.response.AiPlanResponses.ReviewRhythm;
import com.visionmapping.dto.response.PlanAddResponses.LastAdd;
import com.visionmapping.entity.BaseAuditableEntity;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.PlanBuilderFinishedPlan;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PlanBuilderFinishedPlanRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ReviewRhythmService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.BiConsumer;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * V76 (FR-76-52, FR-76-53, D-76-10): Undo for the last plan added to a dream,
 * for 7 days (as for the Claude connector). The record of each finished plan
 * keeps the ids the add made and the time each was last changed; when any has
 * changed since, or something was added under one, nothing is undone. Every
 * lookup is by the caller's own dream, so another user's dream answers 404.
 */
@Service
@RequiredArgsConstructor
public class PlanUndoService {

    public static final Duration UNDO_WINDOW = Duration.ofDays(7);
    static final String CHANGED_SINCE = "Some of this plan has changed since. Archive items one by one on the vision map.";
    static final String UNDO_REASON = "Undone in Build my plan";

    private final PlanBuilderFinishedPlanRepository finishedPlans;
    private final EntityLookup lookup;
    private final AiPlanFeedbackService feedback;
    private final ReviewRhythmService rhythms;
    private final DreamService dreamService;
    private final HelperService helperService;
    private final VisionStepRepository stepRepository;
    private final TaskItemRepository taskRepository;
    private final ObstacleRepository obstacleRepository;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    /** The links an add makes on a partner that had none at that level; empty ids where it had one. */
    record PartnerLink(Long partnerId, @Nullable Long goalId, @Nullable Long stepId) {
    }

    /** What one add made and changed. stamps holds each item's last change right after the add, by kind and id. */
    record AddedItems(PlanAddResult made, List<PartnerLink> links, boolean rhythmSaved, @Nullable ReviewRhythm rhythmBefore,
                      @Nullable ReviewRhythm rhythmAfter, boolean coachDream, Map<String, Instant> stamps) {
        AddedItems {
            links = Copies.list(links);
            stamps = Copies.map(stamps);
        }
    }

    /** The goal and step links this add will set on a partner (see PartnerService.linkToPlanIfFree). */
    PartnerLink freeLinks(Long partnerId, @Nullable Long goalId, @Nullable Long stepId) {
        Partner partner = lookup.partner(partnerId);
        return new PartnerLink(partnerId, partner.getRelatedGoal() == null ? goalId : null, partner.getRelatedStep() == null ? stepId : null);
    }

    /** Kept with the finished plan, last in the transaction that adds it. */
    void remember(PlanBuilderFinishedPlan finished, PlanAddResult made, List<PartnerLink> links, boolean rhythmSaved,
                  @Nullable ReviewRhythm rhythmBefore, boolean coachDream) {
        Long dreamId = Objects.requireNonNull(finished.getDreamId());
        // Every pending change is written first, so the times kept are the final ones.
        finishedPlans.flush();
        Map<String, Instant> stamps = new LinkedHashMap<>();
        eachItem(made, (key, item) -> stamps.put(key, item.getUpdatedAt()));
        finished.setAddedItems(objectMapper.writeValueAsString(new AddedItems(made, links, rhythmSaved, rhythmBefore,
                rhythmSaved ? rhythms.get(dreamId).orElse(null) : null, coachDream, stamps)));
    }

    /** The last plan added to the dream, while it can be undone; empty when there is none or its items are already archived. */
    @Transactional(readOnly = true)
    public Optional<LastAdd> last(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        return latest(dream).flatMap(finished -> {
            AddedItems added = read(finished);
            PlanAddResult made = added.made();
            boolean stillThere = made.goalIds().stream().anyMatch(id -> !lookup.goal(id).isArchived())
                    || made.stepIds().stream().anyMatch(id -> !lookup.step(id).isArchived())
                    || made.taskIds().stream().anyMatch(id -> !lookup.task(id).isArchived())
                    || made.obstacleIds().stream().anyMatch(id -> !lookup.obstacle(id).isArchived());
            return stillThere ? Optional.of(new LastAdd(finished.getFinishedAt(), finished.getFinishedAt().plus(UNDO_WINDOW),
                    made.goalIds().size(), made.stepIds().size(), made.taskIds().size(), added.coachDream())) : Optional.empty();
        });
    }

    /** Archives what the last add made and puts back what it changed; includeDream also archives a coach-made dream. */
    @Transactional
    public void undoLast(Long dreamId, boolean includeDream) {
        Dream dream = lookup.dream(dreamId);
        PlanBuilderFinishedPlan finished = latest(dream)
                .orElseThrow(() -> new ResourceNotFoundException("There is no plan from the last 7 days to undo."));
        AddedItems added = read(finished);
        if (includeDream && !added.coachDream()) {
            throw new BusinessRuleException("This dream was not made for this plan. Archive it on the vision map.");
        }
        if (changedSince(dream.getId(), added)) {
            throw new BusinessRuleException(CHANGED_SINCE);
        }
        PlanAddResult made = added.made();
        feedback.undo(new AiPlanUndoRequest(null, made.goalIds(), made.stepIds(), made.taskIds(), made.partnerIds(), made.obstacleIds(),
                made.helperIds(), made.complexStepIds()));
        added.links().forEach(this::unlink);
        if (added.rhythmSaved()) {
            ReviewRhythm before = added.rhythmBefore();
            rhythms.save(dream.getId(), before == null ? new ReviewRhythmRequest(false, null, null, false)
                    : new ReviewRhythmRequest(before.daily(), before.weeklyDay(), before.monthlyDay(), before.quarterly()));
        }
        if (includeDream) {
            dreamService.archiveDream(dream.getId(), UNDO_REASON);
        }
        finished.setUndoneAt(clock.instant());
    }

    private Optional<PlanBuilderFinishedPlan> latest(Dream dream) {
        return finishedPlans.findFirstByUserIdAndDreamIdAndUndoneAtIsNullAndAddedItemsIsNotNullAndFinishedAtAfterOrderByFinishedAtDescIdDesc(
                lookup.userId(), dream.getId(), clock.instant().minus(UNDO_WINDOW));
    }

    /** Whether the user has changed any of it: an item, the rhythm, or something added under a new goal or step. */
    private boolean changedSince(Long dreamId, AddedItems added) {
        PlanAddResult made = added.made();
        Set<String> changed = new HashSet<>();
        eachItem(made, (key, item) -> {
            if (!Objects.equals(added.stamps().get(key), item.getUpdatedAt())) {
                changed.add(key);
            }
        });
        if (!changed.isEmpty() || added.rhythmSaved() && !Objects.equals(rhythms.get(dreamId).orElse(null), added.rhythmAfter())) {
            return true;
        }
        Long userId = lookup.userId();
        Set<Long> stepIds = Set.copyOf(made.stepIds());
        Set<Long> taskIds = Set.copyOf(made.taskIds());
        Set<Long> obstacleIds = Set.copyOf(made.obstacleIds());
        boolean newStep = made.goalIds().stream().flatMap(id -> stepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(id, userId).stream())
                .map(VisionStep::getId).anyMatch(id -> !stepIds.contains(id));
        boolean newTask = java.util.stream.Stream.concat(made.stepIds().stream(), made.complexStepIds().stream())
                .flatMap(id -> taskRepository.findByStep_IdAndUser_IdAndArchivedFalse(id, userId).stream())
                .map(TaskItem::getId).anyMatch(id -> !taskIds.contains(id));
        boolean newObstacle = made.stepIds().stream().flatMap(id -> obstacleRepository.findByRelatedStep_Id(id).stream())
                .anyMatch(obstacle -> !obstacle.isArchived() && !obstacleIds.contains(obstacle.getId()));
        return newStep || newTask || newObstacle;
    }

    private void eachItem(PlanAddResult made, BiConsumer<String, BaseAuditableEntity> use) {
        made.goalIds().forEach(id -> use.accept("goal:" + id, lookup.goal(id)));
        made.stepIds().forEach(id -> use.accept("step:" + id, lookup.step(id)));
        made.complexStepIds().forEach(id -> use.accept("step:" + id, lookup.step(id)));
        made.taskIds().forEach(id -> use.accept("task:" + id, lookup.task(id)));
        made.obstacleIds().forEach(id -> use.accept("obstacle:" + id, lookup.obstacle(id)));
        made.partnerIds().forEach(id -> use.accept("partner:" + id, lookup.partner(id)));
        made.helperIds().forEach(id -> use.accept("helper:" + id, helperService.helper(id)));
    }

    /** Takes off a link the add made, when the partner still has it. */
    private void unlink(PartnerLink link) {
        Partner partner = lookup.partner(link.partnerId());
        if (link.goalId() != null && partner.getRelatedGoal() != null && link.goalId().equals(partner.getRelatedGoal().getId())) {
            partner.setRelatedGoal(null);
        }
        if (link.stepId() != null && partner.getRelatedStep() != null && link.stepId().equals(partner.getRelatedStep().getId())) {
            partner.setRelatedStep(null);
        }
    }

    private AddedItems read(PlanBuilderFinishedPlan finished) {
        try {
            return objectMapper.readValue(finished.getAddedItems(), AddedItems.class);
        } catch (JacksonException exception) {
            throw new IllegalStateException("A stored plan record could not be read", exception);
        }
    }
}
