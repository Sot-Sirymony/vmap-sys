package com.visionmapping.repository;

import com.visionmapping.entity.StreamlineBelief;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V82: the beliefs of a Streamline review's Boil it down stage. */
public interface StreamlineBeliefRepository extends JpaRepository<StreamlineBelief, Long> {

    List<StreamlineBelief> findByReview_IdOrderBySortOrderAscIdAsc(Long reviewId);

    Optional<StreamlineBelief> findByIdAndReview_Id(Long id, Long reviewId);
}
