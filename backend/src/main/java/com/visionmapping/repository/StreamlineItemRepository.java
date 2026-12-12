package com.visionmapping.repository;

import com.visionmapping.entity.StreamlineItem;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V27: the steps and tasks in a Streamline review's scope. */
public interface StreamlineItemRepository extends JpaRepository<StreamlineItem, Long> {

    List<StreamlineItem> findByReview_IdOrderByIdAsc(Long reviewId);

    Optional<StreamlineItem> findByIdAndReview_Id(Long id, Long reviewId);

    /** V32 (D-32-9): this user's "Remind me" items, in every review. */
    @Query("select i from StreamlineItem i where i.review.user.id = :userId and i.automation = com.visionmapping.entity.enums.AutomationChoice.REMIND")
    List<StreamlineItem> findReminders(@Param("userId") Long userId);

    /** Items this user cut since a date, for the dashboard (cut and brought back this quarter). */
    @Query("select i from StreamlineItem i where i.review.user.id = :userId and i.archivedAt is not null and i.archivedAt >= :since")
    List<StreamlineItem> findArchivedSince(@Param("userId") Long userId, @Param("since") Instant since);

    /** V45 (FR-45-05): stage 1 answers in reviews started since a date: users, items with a source, items with a named owner. */
    @Query("select count(distinct i.review.user.id), count(i), sum(case when i.requirementSource = com.visionmapping.entity.enums.RequirementSource.SELF"
            + " or (i.requirementSource <> com.visionmapping.entity.enums.RequirementSource.NOT_SURE and i.ownerUnnamed = false"
            + " and i.requirementOwner is not null and trim(i.requirementOwner) <> '') then 1 else 0 end)"
            + " from StreamlineItem i where i.review.startedAt >= :since and i.requirementSource is not null")
    List<Object[]> countOwners(@Param("since") Instant since);

    /** V45 (FR-45-05): per completed review started since a date: the review id, items cut, items brought back. */
    @Query("select i.review.id, sum(case when i.decision in (com.visionmapping.entity.enums.StreamlineDecision.DELETE,"
            + " com.visionmapping.entity.enums.StreamlineDecision.MERGE) then 1 else 0 end),"
            + " sum(case when i.restoredAt is not null and (i.decision is null or i.decision <> com.visionmapping.entity.enums.StreamlineDecision.KEEP)"
            + " then 1 else 0 end) from StreamlineItem i where i.review.startedAt >= :since"
            + " and i.review.status = com.visionmapping.entity.enums.StreamlineStatus.COMPLETED group by i.review.id")
    List<Object[]> countCutPerCompletedReview(@Param("since") Instant since);
}
