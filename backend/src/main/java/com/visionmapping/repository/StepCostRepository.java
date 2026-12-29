package com.visionmapping.repository;

import com.visionmapping.entity.StepCost;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StepCostRepository extends JpaRepository<StepCost, Long> {

    List<StepCost> findByUserIdOrderByStepId(Long userId);

    /** Every step of the dream, archived ones too: they keep their amount and its currency. */
    @Query("select c from StepCost c, VisionStep s where s.id = c.stepId and c.userId = :userId and s.goal.dream.id = :dreamId")
    List<StepCost> findOfDream(@Param("userId") Long userId, @Param("dreamId") Long dreamId);
}
