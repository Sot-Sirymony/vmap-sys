package com.visionmapping.repository;

import com.visionmapping.entity.SituationCoachShare;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V134 (FR-134-34). */
public interface SituationCoachShareRepository extends JpaRepository<SituationCoachShare, Long> {

    Optional<SituationCoachShare> findByUser_IdAndCoach_Id(Long userId, Long coachId);

    /** At once: when the person stops, shares with a new coach, or leaves the cohort. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from SituationCoachShare s where s.user.id = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
