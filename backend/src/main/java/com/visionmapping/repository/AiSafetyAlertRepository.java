package com.visionmapping.repository;

import com.visionmapping.entity.AiSafetyAlert;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AiSafetyAlertRepository extends JpaRepository<AiSafetyAlert, Long> {

    List<AiSafetyAlert> findByCoach_IdOrderByCreatedAtDesc(Long coachId);

    List<AiSafetyAlert> findByCoachIsNullOrderByCreatedAtDesc();

    long countByCoach_IdAndAcknowledgedAtIsNull(Long coachId);

    long countByCoachIsNullAndAcknowledgedAtIsNull();

    /** V104 (FR-104-11): the open alerts about the members of one cohort. */
    List<AiSafetyAlert> findByUser_Cohort_IdAndAcknowledgedAtIsNull(Long cohortId);
}
