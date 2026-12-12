package com.visionmapping.repository;

import com.visionmapping.entity.StreamlineReviewResult;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V45 (FR-45-02): the 90-day results of completed Streamline reviews. */
public interface StreamlineReviewResultRepository extends JpaRepository<StreamlineReviewResult, Long> {

    boolean existsByReview_Id(Long reviewId);

    List<StreamlineReviewResult> findByUser_Id(Long userId);

    /** V45 (FR-45-05): results fixed on or after a date, for the counts-only report. */
    List<StreamlineReviewResult> findBySnapshotDateGreaterThanEqual(java.time.LocalDate since);
}
