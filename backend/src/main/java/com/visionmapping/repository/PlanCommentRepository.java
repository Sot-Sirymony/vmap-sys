package com.visionmapping.repository;

import com.visionmapping.entity.PlanComment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlanCommentRepository extends JpaRepository<PlanComment, Long> {

    List<PlanComment> findByUserIdAndDreamIdAndArchivedFalseOrderByCreatedAtDescIdDesc(Long userId, Long dreamId);

    List<PlanComment> findByUserIdAndGoalIdAndArchivedFalseOrderByCreatedAtDescIdDesc(Long userId, Long goalId);

    List<PlanComment> findByUserIdAndStepIdAndArchivedFalseOrderByCreatedAtDescIdDesc(Long userId, Long stepId);

    List<PlanComment> findByUserIdOrderById(Long userId);
}
