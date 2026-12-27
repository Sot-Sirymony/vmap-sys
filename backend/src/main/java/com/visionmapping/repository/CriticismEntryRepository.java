package com.visionmapping.repository;

import com.visionmapping.entity.CriticismEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V66: CriticismEntry rows, always read through the owner's id (GS-FR-01). */
public interface CriticismEntryRepository extends JpaRepository<CriticismEntry, Long>, UserScopedRepository<CriticismEntry> {

    List<CriticismEntry> findByUser_IdAndArchivedFalseAndEntryDateBetween(Long userId, LocalDate from, LocalDate to);

    /** V107 (FR-107-28): changes the user planned and has not made. */
    @Query("select count(c) from CriticismEntry c where c.user.id = :userId and c.archived = false"
            + " and c.changeMadeOn is null and c.changePlanned is not null and trim(c.changePlanned) <> ''")
    long countChangesNotMade(@Param("userId") Long userId);

    /** V107 (FR-107-14): the entries that led to a task, with that task. */
    @EntityGraph(attributePaths = "task")
    List<CriticismEntry> findByUser_IdAndTaskIsNotNull(Long userId);
}
