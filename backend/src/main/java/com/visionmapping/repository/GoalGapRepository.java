package com.visionmapping.repository;

import com.visionmapping.entity.GoalGap;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: GoalGap rows, always read through the owner's id (GS-FR-01). */
public interface GoalGapRepository extends JpaRepository<GoalGap, Long>, UserScopedRepository<GoalGap> {

    List<GoalGap> findByUser_IdAndGoal_IdAndArchivedFalse(Long userId, Long goalId);
}
