package com.visionmapping.repository;

import com.visionmapping.entity.DailyEntry;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: DailyEntry rows, always read through the owner's id (GS-FR-01). */
public interface DailyEntryRepository extends JpaRepository<DailyEntry, Long> {

    List<DailyEntry> findByUser_Id(Long userId);

    Optional<DailyEntry> findByUser_IdAndEntryDate(Long userId, LocalDate date);

    List<DailyEntry> findByUser_IdAndEntryDateBetweenOrderByEntryDateAsc(Long userId, LocalDate from, LocalDate to);

    /** The streak reads back from yesterday; the newest first. */
    List<DailyEntry> findByUser_IdAndEntryDateLessThanOrderByEntryDateDesc(Long userId, LocalDate before);
}
