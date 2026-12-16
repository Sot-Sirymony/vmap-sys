package com.visionmapping.repository;

import com.visionmapping.entity.PassionCheck;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: PassionCheck rows, always read through the owner's id (GS-FR-01). */
public interface PassionCheckRepository extends JpaRepository<PassionCheck, Long> {

    List<PassionCheck> findByUser_Id(Long userId);

    List<PassionCheck> findByUser_IdOrderByWeekStartDesc(Long userId);

    Optional<PassionCheck> findByUser_IdAndWeekStart(Long userId, LocalDate weekStart);
}
