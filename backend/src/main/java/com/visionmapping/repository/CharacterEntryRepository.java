package com.visionmapping.repository;

import com.visionmapping.entity.CharacterEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: CharacterEntry rows, always read through the owner's id (GS-FR-01). */
public interface CharacterEntryRepository extends JpaRepository<CharacterEntry, Long>, UserScopedRepository<CharacterEntry> {

    List<CharacterEntry> findByUser_IdAndArchivedFalseAndEntryDateBetween(Long userId, LocalDate from, LocalDate to);
}
