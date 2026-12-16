package com.visionmapping.repository;

import com.visionmapping.entity.ProfileAssessment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: ProfileAssessment rows, always read through the owner's id (GS-FR-01). */
public interface ProfileAssessmentRepository extends JpaRepository<ProfileAssessment, Long> {

    List<ProfileAssessment> findByUser_Id(Long userId);

    List<ProfileAssessment> findByUser_IdOrderByTakenOnDescIdDesc(Long userId);
}
