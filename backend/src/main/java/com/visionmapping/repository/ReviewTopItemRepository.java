package com.visionmapping.repository;

import com.visionmapping.entity.ReviewTopItem;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V81 (FR-81-03): a review's top three. */
public interface ReviewTopItemRepository extends JpaRepository<ReviewTopItem, Long> {

    /** The top items of these reviews, with their task or step, in order. */
    @Query("""
            select i from ReviewTopItem i left join fetch i.task left join fetch i.step
            where i.review.id in :reviewIds
            order by i.review.id, i.position
            """)
    List<ReviewTopItem> findForReviews(@Param("reviewIds") Collection<Long> reviewIds);

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("delete from ReviewTopItem i where i.review.id = :reviewId")
    void deleteByReviewId(@Param("reviewId") Long reviewId);
}
