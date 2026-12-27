package com.visionmapping.service;

import static com.visionmapping.service.support.ServiceSupport.findAllForUser;
import static com.visionmapping.service.support.ServiceSupport.findPageForUser;
import static com.visionmapping.service.support.ServiceSupport.isBlank;
import static com.visionmapping.service.support.ServiceSupport.requireArchived;

import com.visionmapping.config.CacheConfig;
import com.visionmapping.dto.request.ReviewRequest;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.entity.GratitudeEntry;
import com.visionmapping.entity.Review;
import com.visionmapping.entity.enums.GratitudeCategory;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.GratitudeEntryRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Pageables;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Daily/weekly/monthly reviews, including the FR-16 diligence checklist that
 * must be answered as a whole or skipped as a whole.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ReviewService {

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final ReviewRepository reviewRepository;
    private final GratitudeEntryRepository gratitudeEntryRepository;
    private final com.visionmapping.service.support.GrowthClock growthClock;
    private final com.visionmapping.repository.VerseRepository verseRepository;
    private final ReviewLinks links;
    private final java.time.Clock clock;

    static final String DRAFT_TYPES = "Only a weekly or monthly review can be saved as a draft.";
    static final String ONE_DRAFT = "You already have an unfinished %s review for this %s. Continue that one.";

    @Cacheable(CacheConfig.REVIEW_LIST_CACHE)
    @Transactional(readOnly = true)
    public List<ReviewResponse> listReviews(ArchiveFilter archiveFilter) {
        return links.withLinks(findAllForUser(reviewRepository, lookup.userId(), archiveFilter), mapper::toResponse);
    }

    /** V33 (D-33-10): the properties the review list can be sorted by. */
    static final Set<String> REVIEW_SORTS = Set.of("reviewDate", "reviewType", "letterRank", "diligenceScorePercent", "createdAt", "updatedAt");

    /** V33 (D-33-9): one page of the user's reviews. */
    @Transactional(readOnly = true)
    public PagedResponse<ReviewResponse> pageReviews(ArchiveFilter archiveFilter, Pageable pageable) {
        org.springframework.data.domain.Page<Review> page = findPageForUser(reviewRepository, lookup.userId(), archiveFilter,
                Pageables.whitelist(pageable, REVIEW_SORTS));
        List<ReviewResponse> content = links.withLinks(page.getContent(), mapper::toResponse);
        java.util.Map<Long, ReviewResponse> byId = new java.util.HashMap<>();
        content.forEach(response -> byId.put(response.id(), response));
        return PagedResponse.from(page, review -> byId.get(review.getId()));
    }

    public ReviewResponse createReview(ReviewRequest request) {
        validateDiligenceChecklist(request);
        Review entity = Review.builder()
                .user(lookup.currentUser())
                .reviewType(request.reviewType())
                .reviewDate(request.reviewDate() != null ? request.reviewDate() : now())
                .letterRank(request.letterRank())
                .relatedVisionArea(lookup.optionalVisionArea(request.relatedVisionAreaId()))
                .relatedDream(lookup.optionalDream(request.relatedDreamId()))
                .summary(request.summary())
                .completedTasks(request.completedTasks())
                .delayedTasks(request.delayedTasks())
                .blockedTasks(request.blockedTasks())
                .lessonsLearned(request.lessonsLearned())
                .nextActions(request.nextActions())
                .diligenceClearVision(request.diligenceClearVision())
                .diligenceWorkedPlan(request.diligenceWorkedPlan())
                .diligenceUsedLeverage(request.diligenceUsedLeverage())
                .diligencePriorityFirst(request.diligencePriorityFirst())
                .diligenceSmarterRoute(request.diligenceSmarterRoute())
                .diligenceRightlyPlanned(request.diligenceRightlyPlanned())
                .diligenceRightlyPerformed(request.diligenceRightlyPerformed())
                .diligenceExpeditious(request.diligenceExpeditious())
                .diligenceEfficient(request.diligenceEfficient())
                .diligenceQualityOutcome(request.diligenceQualityOutcome())
                .diligenceScorePercent(computeDiligenceScore(request))
                .diligenceNote(request.diligenceNote())
                .draft(Boolean.TRUE.equals(request.draft()))
                .build();
        if (entity.getReviewType() == com.visionmapping.entity.enums.ReviewType.WEEKLY && request.weekStart() == null) {
            // FR-81-01: a weekly review is of the week it is written in, unless another week is given.
            entity.setWeekStart(com.visionmapping.service.support.GrowthClock.weekStart(entity.getReviewDate().toLocalDate()));
        }
        applyWeekFields(entity, request);
        requireOneDraftPerPeriod(entity);
        Review saved = reviewRepository.save(entity);
        links.saveTopItems(saved, request.topItems());
        links.saveDreamDecisions(saved, request.dreamDecisions(), false);
        ReviewResponse response = links.withLinks(saved, mapper::toResponse);
        maybeLogGratitude(request);
        return response;
    }

    @Cacheable(CacheConfig.REVIEW_CACHE)
    @Transactional(readOnly = true)
    public ReviewResponse getReview(Long id) {
        return links.withLinks(lookup.review(id), mapper::toResponse);
    }

    public ReviewResponse updateReview(Long id, ReviewRequest request) {
        validateDiligenceChecklist(request);
        Review entity = lookup.review(id);
        boolean wasFinished = !entity.isDraft();
        entity.setReviewType(request.reviewType());
        if (request.reviewDate() != null) {
            entity.setReviewDate(request.reviewDate());
        }
        if (request.draft() != null) {
            entity.setDraft(request.draft());
        }
        entity.setLetterRank(request.letterRank());
        entity.setRelatedVisionArea(lookup.optionalVisionArea(request.relatedVisionAreaId()));
        entity.setRelatedDream(lookup.optionalDream(request.relatedDreamId()));
        entity.setSummary(request.summary());
        entity.setCompletedTasks(request.completedTasks());
        entity.setDelayedTasks(request.delayedTasks());
        entity.setBlockedTasks(request.blockedTasks());
        entity.setLessonsLearned(request.lessonsLearned());
        entity.setNextActions(request.nextActions());
        entity.setDiligenceClearVision(request.diligenceClearVision());
        entity.setDiligenceWorkedPlan(request.diligenceWorkedPlan());
        entity.setDiligenceUsedLeverage(request.diligenceUsedLeverage());
        entity.setDiligencePriorityFirst(request.diligencePriorityFirst());
        entity.setDiligenceSmarterRoute(request.diligenceSmarterRoute());
        entity.setDiligenceRightlyPlanned(request.diligenceRightlyPlanned());
        entity.setDiligenceRightlyPerformed(request.diligenceRightlyPerformed());
        entity.setDiligenceExpeditious(request.diligenceExpeditious());
        entity.setDiligenceEfficient(request.diligenceEfficient());
        entity.setDiligenceQualityOutcome(request.diligenceQualityOutcome());
        entity.setDiligenceScorePercent(computeDiligenceScore(request));
        entity.setDiligenceNote(request.diligenceNote());
        applyWeekFields(entity, request);
        requireOneDraftPerPeriod(entity);
        links.saveTopItems(entity, request.topItems());
        links.saveDreamDecisions(entity, request.dreamDecisions(), wasFinished);
        ReviewResponse response = links.withLinks(entity, mapper::toResponse);
        maybeLogGratitude(request);
        return response;
    }

    public void archiveReview(Long id) {
        lookup.review(id).setArchived(true);
    }

    public void restoreReview(Long id) {
        lookup.review(id).setArchived(false);
    }

    public void permanentlyDeleteReview(Long id) {
        Review review = lookup.review(id);
        requireArchived(review.isArchived(), "Review");
        links.forgetFollowUps(review);
        reviewRepository.delete(review);
    }

    /** FR-81-01: a review written without a date is written now, in the user's own time zone. */
    private java.time.LocalDateTime now() {
        return java.time.LocalDateTime.now(clock.withZone(growthClock.zoneOf(lookup.currentUser())))
                .truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
    }

    /**
     * FR-81-06: only a weekly or monthly review can be a draft, and the user keeps
     * one draft per type and period (the week, or the calendar month of the review
     * date), so "Save and finish later" always continues the same review.
     */
    private void requireOneDraftPerPeriod(Review entity) {
        if (!entity.isDraft()) {
            return;
        }
        com.visionmapping.entity.enums.ReviewType type = entity.getReviewType();
        if (type != com.visionmapping.entity.enums.ReviewType.WEEKLY && type != com.visionmapping.entity.enums.ReviewType.MONTHLY) {
            throw new BusinessRuleException(DRAFT_TYPES);
        }
        Object period = period(entity);
        boolean another = reviewRepository.findByUser_IdAndReviewTypeAndDraftTrueAndArchivedFalse(lookup.userId(), type).stream()
                .filter(other -> !Objects.equals(other.getId(), entity.getId()))
                .anyMatch(other -> Objects.equals(period(other), period));
        if (another) {
            boolean weekly = type == com.visionmapping.entity.enums.ReviewType.WEEKLY;
            throw new BusinessRuleException(ONE_DRAFT.formatted(weekly ? "weekly" : "monthly", weekly ? "week" : "month"));
        }
    }

    private static Object period(Review review) {
        if (review.getReviewType() == com.visionmapping.entity.enums.ReviewType.WEEKLY) {
            return review.getWeekStart() != null ? review.getWeekStart()
                    : com.visionmapping.service.support.GrowthClock.weekStart(review.getReviewDate().toLocalDate());
        }
        return java.time.YearMonth.from(review.getReviewDate());
    }

    /**
     * FR-59.3: the prompt is transient — never stored on the Review itself —
     * so a non-blank note logs a fresh OTHER-category GratitudeEntry on
     * every save it appears in, create or update alike. Leaving it blank
     * has no effect, matching BR-42's diligence gate staying untouched.
     */
    private void maybeLogGratitude(ReviewRequest request) {
        if (isBlank(request.gratitudeNote())) {
            return;
        }
        GratitudeEntry entry = GratitudeEntry.builder()
                .user(lookup.currentUser())
                .category(GratitudeCategory.OTHER)
                .description(request.gratitudeNote())
                .build();
        gratitudeEntryRepository.save(entry);
    }

    /**
     * FR-16 / FR-53: the diligence checklist is answered as a whole or
     * skipped as a whole — a half-answered checklist would silently read as
     * "not met" on the unanswered questions. Widened from five checks to
     * ten by FR-53 (BR-42); the rule itself is unchanged.
     */
    private void validateDiligenceChecklist(ReviewRequest request) {
        List<Boolean> answers = diligenceAnswers(request);
        long answered = answers.stream().filter(Objects::nonNull).count();
        if (answered != 0 && answered != answers.size()) {
            throw new BusinessRuleException("Answer every diligence question, or skip the whole checklist.");
        }
    }

    /**
     * FR-53: met-count / 10 * 100 once every check is answered; null while
     * the checklist is skipped (validateDiligenceChecklist already rejected
     * any half-answered state before this runs).
     */
    @Nullable
    private Integer computeDiligenceScore(ReviewRequest request) {
        List<Boolean> answers = diligenceAnswers(request);
        if (answers.stream().anyMatch(Objects::isNull)) {
            return null;
        }
        long metCount = answers.stream().filter(Boolean::booleanValue).count();
        return (int) (metCount * 100 / answers.size());
    }

    private List<Boolean> diligenceAnswers(ReviewRequest request) {
        List<Boolean> answers = new ArrayList<>();
        answers.add(request.diligenceClearVision());
        answers.add(request.diligenceWorkedPlan());
        answers.add(request.diligenceUsedLeverage());
        answers.add(request.diligencePriorityFirst());
        answers.add(request.diligenceSmarterRoute());
        answers.add(request.diligenceRightlyPlanned());
        answers.add(request.diligenceRightlyPerformed());
        answers.add(request.diligenceExpeditious());
        answers.add(request.diligenceEfficient());
        answers.add(request.diligenceQualityOutcome());
        return answers;
    }

    /**
     * V66 (D-66-12, BR-16): the week, its top verse and next week's focus. For
     * the current week the top verse and the focus open on Sunday; past weeks
     * are open. The verse must be the user's own (404 otherwise).
     */
    private void applyWeekFields(Review entity, ReviewRequest request) {
        if (request.weekStart() != null) {
            entity.setWeekStart(com.visionmapping.service.support.GrowthClock.weekStart(request.weekStart()));
        }
        boolean focusGiven = request.nextWeekFocus() != null && !request.nextWeekFocus().isBlank();
        boolean verseGiven = request.topVerseId() != null && request.topVerseId() != 0;
        if ((focusGiven || verseGiven) && entity.getWeekStart() != null) {
            java.time.LocalDate today = growthClock.today(lookup.currentUser());
            if (!today.isAfter(entity.getWeekStart().plusDays(5))) {
                throw new com.visionmapping.exception.BusinessRuleException(
                        "The top verse and next week's focus open on Sunday, when the week is nearly done.");
            }
        }
        if (request.topVerseId() != null) {
            entity.setTopVerseId(request.topVerseId() == 0 ? null : verseRepository.findById(request.topVerseId())
                    .filter(verse -> verse.getUser().getId().equals(lookup.userId()))
                    .orElseThrow(() -> new com.visionmapping.exception.ResourceNotFoundException(
                            "Verse not found: " + request.topVerseId()))
                    .getId());
        }
        if (request.nextWeekFocus() != null) {
            entity.setNextWeekFocus(focusGiven ? request.nextWeekFocus().trim() : null);
        }
    }
}
