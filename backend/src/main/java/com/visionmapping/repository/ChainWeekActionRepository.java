package com.visionmapping.repository;

import com.visionmapping.entity.ChainWeekAction;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

/** V69 (DC-FR-04): weekly chain actions, always read through the owner's id. */
public interface ChainWeekActionRepository extends JpaRepository<ChainWeekAction, Long> {

    List<ChainWeekAction> findByUser_IdOrderByWeekStartDescIdDesc(Long userId);

    List<ChainWeekAction> findByUser_IdAndWeekStart(Long userId, LocalDate weekStart);

    Optional<ChainWeekAction> findByUser_IdAndChainKeyAndWeekStart(Long userId, String chainKey, LocalDate weekStart);

    Optional<ChainWeekAction> findByIdAndUser_Id(Long id, Long userId);

    /** V107 (FR-107-14): the entries that led to a task, with that task. */
    @EntityGraph(attributePaths = "task")
    List<ChainWeekAction> findByUser_IdAndTaskIsNotNull(Long userId);
}
