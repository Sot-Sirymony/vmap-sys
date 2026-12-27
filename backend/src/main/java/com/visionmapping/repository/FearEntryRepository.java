package com.visionmapping.repository;

import com.visionmapping.entity.FearEntry;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FearEntryRepository extends JpaRepository<FearEntry, Long>, UserScopedRepository<FearEntry> {

    boolean existsByUser_IdAndArchivedFalse(Long userId);

    /** V107 (FR-107-14): the entries that led to a task, with that task. */
    @EntityGraph(attributePaths = "task")
    List<FearEntry> findByUser_IdAndTaskIsNotNull(Long userId);
}
