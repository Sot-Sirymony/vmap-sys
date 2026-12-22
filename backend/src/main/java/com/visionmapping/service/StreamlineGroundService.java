package com.visionmapping.service;

import com.visionmapping.dto.request.StreamlineRequests;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.StreamlineBelief;
import com.visionmapping.entity.StreamlineOption;
import com.visionmapping.entity.StreamlinePart;
import com.visionmapping.entity.StreamlineItem;
import com.visionmapping.entity.StreamlineReview;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.BeliefBasis;
import com.visionmapping.entity.enums.LimitSource;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.StreamlineStageState;
import com.visionmapping.entity.enums.StreamlineVerdict;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StageIncompleteException;
import com.visionmapping.repository.StreamlineBeliefRepository;
import com.visionmapping.repository.StreamlineItemRepository;
import com.visionmapping.repository.StreamlineOptionRepository;
import com.visionmapping.repository.StreamlinePartRepository;
import com.visionmapping.repository.StreamlineReviewRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V82 (BRD 82, WP1): the Boil it down stage of a Streamline review, before the
 * five stages (D-82-1). The real goal, beliefs marked checked or inherited,
 * the parts and their cost, and new answers with an optional small test in the
 * plan. Every call is scoped to the owner (FR-82-09); removing an answer
 * archives it, so it can be restored.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class StreamlineGroundService {

    static final int MAX_BELIEFS = 30;
    static final int MAX_PARTS = 12;
    static final int MAX_OPTIONS = 5;
    static final String TARGET = "Streamline review";
    /** The length of an item's "why" (V27). */
    static final int WHY_MAX = 300;
    static final String NOT_PART = "This review started before Boil it down, so it has no Boil it down stage.";

    private final EntityLookup lookup;
    private final StreamlineReviewRepository reviews;
    private final StreamlineItemRepository items;
    private final StreamlineBeliefRepository beliefs;
    private final StreamlinePartRepository parts;
    private final StreamlineOptionRepository options;
    private final StreamlineGroundViews views;
    private final StreamlineReviewService reviewService;
    private final TaskItemService taskService;
    private final VisionStepService stepService;
    private final TaskItemRepository taskRepository;
    private final VisionStepRepository stepRepository;

    private final SecurityEventService securityEvents;

    // ---------- The real goal and the usual cost (FR-82-02, FR-82-04) ----------

    public StreamlineResponses.Review saveGround(Long reviewId, StreamlineRequests.Ground request) {
        StreamlineReview review = editable(reviewId);
        review.setRealGoal(blankToNull(request.realGoal()));
        review.setUsualCost(request.usualCost());
        review.setCostUnit(request.usualCost() == null && request.costUnit() == null ? null : request.costUnit());
        if (request.usualCost() != null && request.costUnit() == null) {
            throw new BusinessRuleException("Say whether the usual cost is money or hours.");
        }
        return reviewService.get(reviewId);
    }

    // ---------- Beliefs (FR-82-03) ----------

    public StreamlineResponses.Review addBelief(Long reviewId, StreamlineRequests.Belief request) {
        StreamlineReview review = editable(reviewId);
        List<StreamlineBelief> active = views.activeBeliefs(review);
        if (active.size() >= MAX_BELIEFS) {
            throw new BusinessRuleException("Up to " + MAX_BELIEFS + " beliefs. Remove one to add another.");
        }
        StreamlineBelief belief = StreamlineBelief.builder().review(review).text(request.text().strip())
                .sortOrder(nextOrder(active.stream().map(StreamlineBelief::getSortOrder).toList())).build();
        apply(review, belief, request);
        beliefs.save(belief);
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review updateBelief(Long reviewId, Long beliefId, StreamlineRequests.Belief request) {
        StreamlineReview review = editable(reviewId);
        StreamlineBelief belief = belief(review, beliefId);
        belief.setText(request.text().strip());
        apply(review, belief, request);
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review archiveBelief(Long reviewId, Long beliefId) {
        belief(editable(reviewId), beliefId).setArchived(true);
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review restoreBelief(Long reviewId, Long beliefId) {
        StreamlineReview review = editable(reviewId);
        StreamlineBelief belief = belief(review, beliefId);
        if (belief.isArchived() && views.activeBeliefs(review).size() >= MAX_BELIEFS) {
            throw new BusinessRuleException("Up to " + MAX_BELIEFS + " beliefs. Remove one to bring this one back.");
        }
        belief.setArchived(false);
        return reviewService.get(reviewId);
    }

    /** The new order of the active beliefs: each id once. */
    public StreamlineResponses.Review orderBeliefs(Long reviewId, StreamlineRequests.Order request) {
        StreamlineReview review = editable(reviewId);
        List<StreamlineBelief> active = views.activeBeliefs(review);
        Set<Long> activeIds = new HashSet<>(active.stream().map(StreamlineBelief::getId).toList());
        if (request.ids().size() != activeIds.size() || !activeIds.equals(new HashSet<>(request.ids()))) {
            throw new BusinessRuleException("List every belief once to change their order.");
        }
        for (StreamlineBelief belief : active) {
            belief.setSortOrder(request.ids().indexOf(belief.getId()));
        }
        return reviewService.get(reviewId);
    }

    /** D-82-3: a mark, a limit and where it comes from; a person's limit names the person (V45). D-82-7: an item of this review. */
    private void apply(StreamlineReview review, StreamlineBelief belief, StreamlineRequests.Belief request) {
        belief.setBasis(request.basis());
        belief.setLimit(request.limit());
        LimitSource source = request.limit() ? request.limitSource() : null;
        belief.setLimitSource(source);
        boolean person = source == LimitSource.PERSON;
        String name = person ? blankToNull(request.ownerName()) : null;
        if (person && name == null && !request.ownerUnnamed()) {
            throw new BusinessRuleException("Name the person who set this limit, or mark it as a role, not a person.");
        }
        belief.setOwnerName(name);
        belief.setOwnerUnnamed(person && name == null && request.ownerUnnamed());
        belief.setItem(request.itemId() == null ? null : item(review, request.itemId()));
    }

    // ---------- Parts (FR-82-04) ----------

    public StreamlineResponses.Review addPart(Long reviewId, StreamlineRequests.Part request) {
        StreamlineReview review = editable(reviewId);
        List<StreamlinePart> active = parts.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).stream()
                .filter(part -> !part.isArchived()).toList();
        if (active.size() >= MAX_PARTS) {
            throw new BusinessRuleException("Up to " + MAX_PARTS + " parts. Remove one to add another.");
        }
        parts.save(StreamlinePart.builder().review(review).name(request.name().strip()).cost(request.cost())
                .sortOrder(nextOrder(active.stream().map(StreamlinePart::getSortOrder).toList())).build());
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review updatePart(Long reviewId, Long partId, StreamlineRequests.Part request) {
        StreamlinePart part = part(editable(reviewId), partId);
        part.setName(request.name().strip());
        part.setCost(request.cost());
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review archivePart(Long reviewId, Long partId) {
        part(editable(reviewId), partId).setArchived(true);
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review restorePart(Long reviewId, Long partId) {
        StreamlineReview review = editable(reviewId);
        StreamlinePart part = part(review, partId);
        long active = parts.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).stream().filter(other -> !other.isArchived()).count();
        if (part.isArchived() && active >= MAX_PARTS) {
            throw new BusinessRuleException("Up to " + MAX_PARTS + " parts. Remove one to bring this one back.");
        }
        part.setArchived(false);
        return reviewService.get(reviewId);
    }

    // ---------- New answers and their small test (FR-82-05, FR-82-06) ----------

    public StreamlineResponses.Review addOption(Long reviewId, StreamlineRequests.Option request) {
        StreamlineReview review = editable(reviewId);
        List<StreamlineOption> active = views.activeOptions(review);
        if (active.size() >= MAX_OPTIONS) {
            throw new BusinessRuleException("Up to " + MAX_OPTIONS + " new answers. Remove one to add another.");
        }
        options.save(StreamlineOption.builder().review(review).text(request.text().strip()).nobodyUses(request.nobodyUses())
                .sortOrder(nextOrder(active.stream().map(StreamlineOption::getSortOrder).toList())).build());
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review updateOption(Long reviewId, Long optionId, StreamlineRequests.Option request) {
        StreamlineOption option = option(editable(reviewId), optionId);
        option.setText(request.text().strip());
        option.setNobodyUses(request.nobodyUses());
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review archiveOption(Long reviewId, Long optionId) {
        option(editable(reviewId), optionId).setArchived(true);
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review restoreOption(Long reviewId, Long optionId) {
        StreamlineReview review = editable(reviewId);
        StreamlineOption option = option(review, optionId);
        if (option.isArchived() && views.activeOptions(review).size() >= MAX_OPTIONS) {
            throw new BusinessRuleException("Up to " + MAX_OPTIONS + " new answers. Remove one to bring this one back.");
        }
        option.setArchived(false);
        return reviewService.get(reviewId);
    }

    /**
     * FR-82-06: a small test of a new answer, made through the usual task and
     * step rules. On a step: a task on it. On a goal: a task on the chosen step
     * of that goal, or a new step on the goal when none is chosen.
     */
    public StreamlineResponses.Review testOption(Long reviewId, Long optionId, StreamlineRequests.OptionTest request) {
        StreamlineReview review = editable(reviewId);
        StreamlineOption option = option(review, optionId);
        if (option.isArchived()) {
            throw new BusinessRuleException("Bring this answer back before testing it.");
        }
        if (option.getTestTask() != null || option.getTestStep() != null) {
            throw new BusinessRuleException("This answer already has a test.");
        }
        AppUser user = lookup.currentUser();
        String owner = truncate(user.getFullName() == null || user.getFullName().isBlank() ? "Me" : user.getFullName(), 160);
        String title = truncate(option.getText(), 220);
        String note = "Trial from Streamline review " + review.getCode() + ".";
        VisionStep onStep = testStep(review, request.stepId());
        if (onStep != null) {
            TaskItemResponse task = taskService.createTask(new TaskItemRequest(onStep.getId(), title, note, owner, Priority.MEDIUM, null,
                    null, request.dueDate(), WorkStatus.NOT_STARTED, BigDecimal.ZERO, null, null, null, null, null, null));
            option.setTestTask(taskRepository.getReferenceById(task.id()));
        } else {
            Goal goal = review.getGoal();
            int next = stepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(goal.getId(), user.getId()).stream()
                    .map(VisionStep::getSequenceNumber).filter(Objects::nonNull).max(Comparator.naturalOrder()).orElse(0) + 1;
            VisionStepResponse step = stepService.createStep(new VisionStepRequest(goal.getId(), title, note, owner, next, false,
                    Priority.MEDIUM, request.dueDate(), WorkStatus.NOT_STARTED, null, null, null));
            option.setTestStep(stepRepository.getReferenceById(step.id()));
        }
        return reviewService.get(reviewId);
    }

    /** The step the test task goes on, or null when a new step is to be made on the anchored goal. */
    @Nullable
    private VisionStep testStep(StreamlineReview review, @Nullable Long stepId) {
        if (review.getStep() != null) {
            if (stepId != null && !stepId.equals(review.getStep().getId())) {
                throw new BusinessRuleException("A test of a step's review goes on that step.");
            }
            return review.getStep();
        }
        if (stepId == null) {
            return null;
        }
        VisionStep step = lookup.step(stepId);
        if (step.isArchived() || step.getGoal() == null || !step.getGoal().getId().equals(review.getGoal().getId())) {
            throw new BusinessRuleException("Choose an open step of this goal for the test.");
        }
        return step;
    }

    // ---------- Done and skip (FR-82-07, FR-82-08) ----------

    @Transactional(noRollbackFor = StageIncompleteException.class)
    public StreamlineResponses.Review complete(Long reviewId) {
        StreamlineReview review = pending(reviewId);
        List<String> missing = StreamlineGroundViews.missing(review, views.activeBeliefs(review), views.activeOptions(review));
        if (!missing.isEmpty()) {
            review.setRefusedCompletions(review.getRefusedCompletions() + 1);
            throw new StageIncompleteException("Boil it down still needs " + String.join(", ", missing) + ".");
        }
        review.setGroundState(StreamlineStageState.DONE);
        review.setGroundReason(null);
        carryIntoQuestion(review);
        return reviewService.get(reviewId);
    }

    public StreamlineResponses.Review notNeeded(Long reviewId, StreamlineRequests.NotNeeded request) {
        StreamlineReview review = pending(reviewId);
        review.setGroundState(StreamlineStageState.NOT_NEEDED);
        review.setGroundReason(request.reason().strip());
        carryIntoQuestion(review);
        return reviewService.get(reviewId);
    }

    /**
     * FR-82-20: on entering stage 1, an item linked to an Inherited or Not sure
     * belief, and not answered yet, starts at Not sure with the belief as its why.
     * The first such belief wins; the user can change the answer as any other.
     */
    private void carryIntoQuestion(StreamlineReview review) {
        for (StreamlineBelief belief : views.activeBeliefs(review)) {
            StreamlineItem item = belief.getItem();
            if (item == null || belief.getBasis() == null || belief.getBasis() == BeliefBasis.CHECKED
                    || item.getVerdict() != null || item.getWhyNeeded() != null) {
                continue;
            }
            item.setVerdict(StreamlineVerdict.NOT_SURE);
            item.setWhyNeeded(truncate(belief.getText(), WHY_MAX));
            item.setFromGround(true);
        }
    }

    // ---------- Lookups ----------

    /** FR-82-09: the owner's review, else 404 (security-logged), before anything else. */
    private StreamlineReview own(Long id) {
        StreamlineReview review = reviews.findById(id).orElseThrow(() -> new ResourceNotFoundException(TARGET + " not found: " + id));
        if (!review.getUser().getId().equals(lookup.userId())) {
            securityEvents.record(SecurityEventType.NOT_OWNER, SecurityOutcome.DENIED, TARGET, id, null);
            throw new ResourceNotFoundException(TARGET + " not found: " + id);
        }
        return review;
    }

    /** An open review with a Boil it down stage. Answers stay editable until the review closes. */
    private StreamlineReview editable(Long id) {
        StreamlineReview review = own(id);
        if (!review.isOpen()) {
            throw new BusinessRuleException("This review is closed.");
        }
        if (review.getGroundState() == null) {
            throw new BusinessRuleException(NOT_PART);
        }
        return review;
    }

    private StreamlineReview pending(Long id) {
        StreamlineReview review = editable(id);
        if (!review.isGroundPending()) {
            throw new BusinessRuleException("Boil it down is already finished.");
        }
        return review;
    }

    private StreamlineBelief belief(StreamlineReview review, Long id) {
        return beliefs.findByIdAndReview_Id(id, review.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Belief not found in this review: " + id));
    }

    private StreamlinePart part(StreamlineReview review, Long id) {
        return parts.findByIdAndReview_Id(id, review.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Part not found in this review: " + id));
    }

    private StreamlineOption option(StreamlineReview review, Long id) {
        return options.findByIdAndReview_Id(id, review.getId())
                .orElseThrow(() -> new ResourceNotFoundException("New answer not found in this review: " + id));
    }

    private StreamlineItem item(StreamlineReview review, Long id) {
        return items.findByIdAndReview_Id(id, review.getId())
                .orElseThrow(() -> new BusinessRuleException("Link the belief to a step or task in this review."));
    }

    private static int nextOrder(List<Integer> orders) {
        return orders.stream().max(Comparator.naturalOrder()).orElse(-1) + 1;
    }

    @Nullable
    private static String blankToNull(@Nullable String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    private static String truncate(String value, int max) {
        return value.length() <= max ? value : value.substring(0, max);
    }
}
