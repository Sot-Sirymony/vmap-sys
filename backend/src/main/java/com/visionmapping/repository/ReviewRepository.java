package com.visionmapping.repository;

import com.visionmapping.entity.Review;
import com.visionmapping.entity.enums.ReviewType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, Long>, UserScopedRepository<Review> {

    /** FR-70: when the last finished review of this type happened (a V81 draft does not count). */
    Optional<Review> findFirstByUser_IdAndReviewTypeAndArchivedFalseAndDraftFalseOrderByReviewDateDesc(Long userId, ReviewType reviewType);

    /** V31 v1 step 3 (DC-FR-50): whether a review of this kind for this dream was done since a time; a draft (V81) is not done. */
    boolean existsByUser_IdAndRelatedDream_IdAndReviewTypeAndArchivedFalseAndDraftFalseAndReviewDateGreaterThanEqual(Long userId, Long dreamId,
            ReviewType reviewType, java.time.LocalDateTime since);

    /** V52 (FR-52-18): the day's Daily review, if one was saved (reviewDate within [from, to)). */
    Optional<Review> findFirstByUser_IdAndReviewTypeAndArchivedFalseAndReviewDateGreaterThanEqualAndReviewDateLessThanOrderByReviewDateDesc(
            Long userId, ReviewType reviewType, java.time.LocalDateTime from, java.time.LocalDateTime to);

    /** V55 (FR-55-11): the week's reviews of one type, for the closed-day marks. */
    java.util.List<Review> findByUser_IdAndReviewTypeAndArchivedFalseAndReviewDateGreaterThanEqualAndReviewDateLessThan(
            Long userId, ReviewType reviewType, java.time.LocalDateTime from, java.time.LocalDateTime to);

    /** V81 (FR-81-06): the user's drafts of one type, to keep one draft per type and period. */
    java.util.List<Review> findByUser_IdAndReviewTypeAndDraftTrueAndArchivedFalse(Long userId, ReviewType reviewType);

    /** V81 (FR-81-22): the user's latest finished weekly review of a week, for that week's top three on Today next week. */
    java.util.Optional<com.visionmapping.entity.Review> findFirstByUser_IdAndReviewTypeAndWeekStartAndArchivedFalseAndDraftFalseOrderByReviewDateDescIdDesc(
            Long userId, com.visionmapping.entity.enums.ReviewType reviewType, java.time.LocalDate weekStart);

    /** V76 (FR-76-41): a finished review that names no dream, so it covers every dream. */
    boolean existsByUser_IdAndRelatedDreamIsNullAndReviewTypeAndArchivedFalseAndDraftFalseAndReviewDateGreaterThanEqual(
            Long userId, ReviewType reviewType, java.time.LocalDateTime since);
}
