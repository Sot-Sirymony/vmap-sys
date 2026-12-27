package com.visionmapping.service;

import com.visionmapping.dto.request.ReviewRequest.ReviewDreamDecisionRequest;
import com.visionmapping.dto.request.ReviewRequest.ReviewTopItemRef;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.Review;
import com.visionmapping.entity.ReviewDreamDecision;
import com.visionmapping.entity.ReviewTopItem;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamDecision;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.ReviewItemKind;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.FollowUpActionRepository;
import com.visionmapping.repository.ReviewDreamDecisionRepository;
import com.visionmapping.repository.ReviewTopItemRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V81 (FR-81-03, FR-81-05): a review's top three and its monthly dream
 * decisions. Saved and read with the review by {@link ReviewService}, inside
 * its transaction, so the user's caches are evicted with the review.
 */
@Component
@RequiredArgsConstructor
class ReviewLinks {

    static final String TOO_MANY = "Choose up to three.";
    static final String NOT_OPEN = "Choose open work for the top three: \"%s\" is already done or archived.";
    static final String MONTHLY_ONLY = "Dream decisions belong to a monthly review.";
    static final String ONE_PER_DREAM = "Choose one decision per dream.";

    private final EntityLookup lookup;
    private final ReviewTopItemRepository topItems;
    private final ReviewDreamDecisionRepository decisions;
    private final DreamService dreamService;
    private final FollowUpActionRepository followUps;

    /** The responses of these reviews with their links, in three queries whatever the number of reviews. */
    List<ReviewResponse> withLinks(List<Review> reviews, Function<Review, ReviewResponse> mapper) {
        if (reviews.isEmpty()) {
            return List.of();
        }
        List<Long> ids = reviews.stream().map(Review::getId).toList();
        Map<Long, List<ReviewResponse.ReviewTopItemResponse>> items = new HashMap<>();
        for (ReviewTopItem item : topItems.findForReviews(ids)) {
            items.computeIfAbsent(item.getReview().getId(), id -> new ArrayList<>()).add(toResponse(item));
        }
        Map<Long, List<ReviewResponse.ReviewDreamDecisionResponse>> dreams = new HashMap<>();
        for (ReviewDreamDecision decision : decisions.findForReviews(ids)) {
            dreams.computeIfAbsent(decision.getReview().getId(), id -> new ArrayList<>()).add(toResponse(decision));
        }
        Map<Long, List<ReviewResponse.ReviewFollowUpResponse>> made = new HashMap<>();
        for (FollowUpAction action : followUps.findForReviews(lookup.userId(), ids)) {
            made.computeIfAbsent(action.getSourceId(), id -> new ArrayList<>()).add(toResponse(action));
        }
        return reviews.stream().map(review -> mapper.apply(review).toBuilder()
                .topItems(items.getOrDefault(review.getId(), List.of()))
                .dreamDecisions(dreams.getOrDefault(review.getId(), List.of()))
                .followUps(made.getOrDefault(review.getId(), List.of()))
                .build()).toList();
    }

    /** FR-81-22: one review's top three, in the order chosen. */
    List<ReviewResponse.ReviewTopItemResponse> topItemsOf(Review review) {
        return topItems.findForReviews(List.of(review.getId())).stream().map(ReviewLinks::toResponse).toList();
    }

    ReviewResponse withLinks(Review review, Function<Review, ReviewResponse> mapper) {
        return withLinks(List.of(review), mapper).get(0);
    }

    /**
     * FR-81-03: replaces the review's top three; null keeps them. A newly chosen
     * item must be open; one already linked stays linked when it is done or archived.
     */
    void saveTopItems(Review review, @Nullable List<ReviewTopItemRef> requested) {
        if (requested == null) {
            return;
        }
        Set<ReviewTopItemRef> unique = new LinkedHashSet<>(requested);
        if (unique.size() > 3) {
            throw new BusinessRuleException(TOO_MANY);
        }
        Set<String> alreadyLinked = new HashSet<>();
        if (review.getId() != null) {
            for (ReviewTopItem item : topItems.findForReviews(List.of(review.getId()))) {
                alreadyLinked.add(key(item));
            }
            topItems.deleteByReviewId(review.getId());
        }
        int position = 0;
        for (ReviewTopItemRef ref : unique) {
            ReviewTopItem.ReviewTopItemBuilder item = ReviewTopItem.builder().review(review).position(position++);
            String key = ref.kind().name() + ":" + ref.id();
            if (ref.kind() == ReviewItemKind.TASK) {
                TaskItem task = lookup.task(ref.id());
                requireOpen(task.isArchived() || task.getStatus() == WorkStatus.COMPLETED, alreadyLinked.contains(key), task.getTitle());
                item.task(task);
            } else {
                VisionStep step = lookup.step(ref.id());
                requireOpen(step.isArchived() || step.getStatus() == WorkStatus.COMPLETED, alreadyLinked.contains(key), step.getTitle());
                item.step(step);
            }
            topItems.save(item.build());
        }
    }

    /**
     * FR-81-05: replaces a monthly review's dream decisions; null keeps them, and a
     * review that is no longer monthly loses them. Pause sets the dream to Paused when
     * the review is finished, once: saving the same finished review again does not
     * pause a dream the user has since resumed.
     */
    void saveDreamDecisions(Review review, @Nullable List<ReviewDreamDecisionRequest> requested, boolean wasFinished) {
        if (review.getReviewType() != ReviewType.MONTHLY) {
            if (requested != null && !requested.isEmpty()) {
                throw new BusinessRuleException(MONTHLY_ONLY);
            }
            if (review.getId() != null) {
                decisions.deleteByReviewId(review.getId());
            }
            return;
        }
        if (requested == null) {
            if (!wasFinished && !review.isDraft() && review.getId() != null) {
                decisions.findForReviews(List.of(review.getId())).stream()
                        .filter(decision -> decision.getDecision() == DreamDecision.PAUSE)
                        .forEach(decision -> pause(decision.getDream()));
            }
            return;
        }
        Set<Long> seen = new HashSet<>();
        for (ReviewDreamDecisionRequest decision : requested) {
            if (!seen.add(decision.dreamId())) {
                throw new BusinessRuleException(ONE_PER_DREAM);
            }
        }
        Map<Long, DreamDecision> before = new HashMap<>();
        if (review.getId() != null) {
            for (ReviewDreamDecision decision : decisions.findForReviews(List.of(review.getId()))) {
                before.put(decision.getDream().getId(), decision.getDecision());
            }
            decisions.deleteByReviewId(review.getId());
        }
        for (ReviewDreamDecisionRequest request : requested) {
            Dream dream = lookup.dream(request.dreamId());
            decisions.save(ReviewDreamDecision.builder().review(review).dream(dream).decision(request.decision())
                    .note(request.note() == null || request.note().isBlank() ? null : request.note().trim()).build());
            boolean newPause = !wasFinished || before.get(dream.getId()) != DreamDecision.PAUSE;
            if (request.decision() == DreamDecision.PAUSE && !review.isDraft() && newPause) {
                pause(dream);
            }
        }
    }

    /** V108: before a review is deleted for good; the tasks made from it stay. */
    void forgetFollowUps(Review review) {
        followUps.deleteForReview(lookup.userId(), review.getId());
    }

    private void pause(Dream dream) {
        if (dream.getStatus() != DreamStatus.PAUSED && !dream.isArchived()) {
            dreamService.updateDreamStatus(dream.getId(), DreamStatus.PAUSED);
        }
    }

    private static void requireOpen(boolean closed, boolean alreadyLinked, String title) {
        if (closed && !alreadyLinked) {
            throw new BusinessRuleException(NOT_OPEN.formatted(title));
        }
    }

    private static String key(ReviewTopItem item) {
        return item.getTask() != null ? ReviewItemKind.TASK.name() + ":" + item.getTask().getId()
                : ReviewItemKind.STEP.name() + ":" + item.getStep().getId();
    }

    private static ReviewResponse.ReviewTopItemResponse toResponse(ReviewTopItem item) {
        if (item.getTask() != null) {
            TaskItem task = item.getTask();
            return new ReviewResponse.ReviewTopItemResponse(ReviewItemKind.TASK.name(), task.getId(), task.getCode(), task.getTitle(),
                    task.getStatus() == null ? null : task.getStatus().name(), task.getStatus() == WorkStatus.COMPLETED, task.isArchived());
        }
        VisionStep step = item.getStep();
        return new ReviewResponse.ReviewTopItemResponse(ReviewItemKind.STEP.name(), step.getId(), step.getCode(), step.getTitle(),
                step.getStatus() == null ? null : step.getStatus().name(), step.getStatus() == WorkStatus.COMPLETED, step.isArchived());
    }

    private static ReviewResponse.ReviewFollowUpResponse toResponse(FollowUpAction action) {
        TaskItem task = action.getTask();
        if (task != null) {
            return new ReviewResponse.ReviewFollowUpResponse(action.getId(), action.getSourceText(), ReviewItemKind.TASK.name(), task.getId(),
                    task.getCode(), task.getTitle(), task.getStatus() == null ? null : task.getStatus().name(), task.getDueDate(),
                    task.getStatus() == WorkStatus.COMPLETED, task.isArchived());
        }
        VisionStep step = action.getStep();
        return new ReviewResponse.ReviewFollowUpResponse(action.getId(), action.getSourceText(), ReviewItemKind.STEP.name(), step.getId(),
                step.getCode(), step.getTitle(), step.getStatus() == null ? null : step.getStatus().name(), step.getTargetDate(),
                step.getStatus() == WorkStatus.COMPLETED, step.isArchived());
    }

    private static ReviewResponse.ReviewDreamDecisionResponse toResponse(ReviewDreamDecision decision) {
        Dream dream = decision.getDream();
        return new ReviewResponse.ReviewDreamDecisionResponse(dream.getId(), dream.getCode(), dream.getTitle(),
                decision.getDecision().name(), decision.getNote(),
                dream.getStatus() == null ? null : dream.getStatus().name(), dream.isArchived());
    }
}
