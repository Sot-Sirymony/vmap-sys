package com.visionmapping.repository;

import com.visionmapping.entity.CriticismEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: CriticismEntry rows, always read through the owner's id (GS-FR-01). */
public interface CriticismEntryRepository extends JpaRepository<CriticismEntry, Long>, UserScopedRepository<CriticismEntry> {

    List<CriticismEntry> findByUser_IdAndArchivedFalseAndEntryDateBetween(Long userId, LocalDate from, LocalDate to);
}
