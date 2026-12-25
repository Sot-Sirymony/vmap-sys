package com.visionmapping.repository;

import com.visionmapping.entity.CoachComment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CoachCommentRepository extends JpaRepository<CoachComment, Long> {

    List<CoachComment> findByUser_IdOrderByCreatedAtDesc(Long userId);

    /** V104 (FR-104-03): the newest comment one coach wrote to one person. */
    Optional<CoachComment> findFirstByUser_IdAndCoach_IdOrderByCreatedAtDesc(Long userId, Long coachId);
}
