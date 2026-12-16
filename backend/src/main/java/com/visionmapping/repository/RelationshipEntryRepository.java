package com.visionmapping.repository;

import com.visionmapping.entity.RelationshipEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: RelationshipEntry rows, always read through the owner's id (GS-FR-01). */
public interface RelationshipEntryRepository extends JpaRepository<RelationshipEntry, Long>, UserScopedRepository<RelationshipEntry> {

    List<RelationshipEntry> findByUser_IdAndArchivedFalseAndEntryDateBetween(Long userId, LocalDate from, LocalDate to);
}
