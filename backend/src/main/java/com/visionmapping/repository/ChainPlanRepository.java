package com.visionmapping.repository;

import com.visionmapping.entity.ChainPlan;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: ChainPlan rows, always read through the owner's id (GS-FR-01). */
public interface ChainPlanRepository extends JpaRepository<ChainPlan, Long> {

    List<ChainPlan> findByUser_Id(Long userId);

    Optional<ChainPlan> findByUser_IdAndChainKey(Long userId, String chainKey);
}
