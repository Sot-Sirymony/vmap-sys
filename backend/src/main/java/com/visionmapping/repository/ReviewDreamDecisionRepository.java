package com.visionmapping.repository;

import com.visionmapping.entity.ReviewDreamDecision;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V81 (FR-81-05): a monthly review's dream decisions. */
public interface ReviewDreamDecisionRepository extends JpaRepository<ReviewDreamDecision, Long> {

    /** The dream decisions of these reviews, with their dream. */
    @Query("""
            select d from ReviewDreamDecision d join fetch d.dream
            where d.review.id in :reviewIds
            order by d.review.id, d.id
            """)
    List<ReviewDreamDecision> findForReviews(@Param("reviewIds") Collection<Long> reviewIds);

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("delete from ReviewDreamDecision d where d.review.id = :reviewId")
    void deleteByReviewId(@Param("reviewId") Long reviewId);
}
