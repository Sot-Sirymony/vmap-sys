package com.visionmapping.repository;

import com.visionmapping.entity.SetbackAttempt;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V66: SetbackAttempt rows, always read through the owner's id (GS-FR-01). */
public interface SetbackAttemptRepository extends JpaRepository<SetbackAttempt, Long>, UserScopedRepository<SetbackAttempt> {

    List<SetbackAttempt> findByUser_IdAndArchivedFalseAndEntryDateBetween(Long userId, LocalDate from, LocalDate to);

    /** V107 (FR-107-28): what still waits for an answer. */
    @Query("select count(s) from SetbackAttempt s where s.user.id = :userId and s.archived = false"
            + " and s.status = 'OPEN' and (s.nextTry is null or trim(s.nextTry) = '')")
    long countOpenWithoutNextTry(@Param("userId") Long userId);

    /** V107 (FR-107-14): the entries that led to a task, with that task. */
    @EntityGraph(attributePaths = "task")
    List<SetbackAttempt> findByUser_IdAndTaskIsNotNull(Long userId);
}
