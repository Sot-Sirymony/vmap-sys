package com.visionmapping.repository;

import com.visionmapping.entity.StreamlinePart;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V82: the parts of a Streamline review's Boil it down stage. */
public interface StreamlinePartRepository extends JpaRepository<StreamlinePart, Long> {

    List<StreamlinePart> findByReview_IdOrderBySortOrderAscIdAsc(Long reviewId);

    Optional<StreamlinePart> findByIdAndReview_Id(Long id, Long reviewId);
}
