package com.visionmapping.repository;

import com.visionmapping.entity.SetbackAttempt;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: SetbackAttempt rows, always read through the owner's id (GS-FR-01). */
public interface SetbackAttemptRepository extends JpaRepository<SetbackAttempt, Long>, UserScopedRepository<SetbackAttempt> {

    List<SetbackAttempt> findByUser_IdAndArchivedFalseAndEntryDateBetween(Long userId, LocalDate from, LocalDate to);

    /** V107 (FR-107-14): the entries that led to a task, with that task. */
    @EntityGraph(attributePaths = "task")
    List<SetbackAttempt> findByUser_IdAndTaskIsNotNull(Long userId);
}
