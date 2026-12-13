package com.visionmapping.repository;

import com.visionmapping.entity.PlanNothingNeeded;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V54 (FR-54-09): "Nothing needed for now" choices, always for one user. */
public interface PlanNothingNeededRepository extends JpaRepository<PlanNothingNeeded, Long> {

    List<PlanNothingNeeded> findByUser_IdAndDream_Id(Long userId, Long dreamId);

    List<PlanNothingNeeded> findByUser_Id(Long userId);

    Optional<PlanNothingNeeded> findByUser_IdAndDream_IdAndRowKey(Long userId, Long dreamId, String rowKey);
}
