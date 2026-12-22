package com.visionmapping.repository;

import com.visionmapping.entity.StreamlineOption;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V82: the options of a Streamline review's Boil it down stage. */
public interface StreamlineOptionRepository extends JpaRepository<StreamlineOption, Long> {

    List<StreamlineOption> findByReview_IdOrderBySortOrderAscIdAsc(Long reviewId);

    Optional<StreamlineOption> findByIdAndReview_Id(Long id, Long reviewId);
}
