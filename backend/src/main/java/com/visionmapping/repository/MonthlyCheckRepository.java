package com.visionmapping.repository;

import com.visionmapping.entity.MonthlyCheck;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V67: MonthlyCheck rows, always read through the owner's id (GS-FR-01). */
public interface MonthlyCheckRepository extends JpaRepository<MonthlyCheck, Long> {

    Optional<MonthlyCheck> findByUser_IdAndMonthStart(Long userId, LocalDate monthStart);

    List<MonthlyCheck> findByUser_Id(Long userId);
}
