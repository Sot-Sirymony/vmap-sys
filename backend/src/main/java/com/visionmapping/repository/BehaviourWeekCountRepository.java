package com.visionmapping.repository;

import com.visionmapping.entity.BehaviourWeekCount;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V92 (FR-92-39): counts by week, with no link to any person. */
public interface BehaviourWeekCountRepository extends JpaRepository<BehaviourWeekCount, LocalDate> {

    List<BehaviourWeekCount> findByWeekStartGreaterThanEqualOrderByWeekStartDesc(LocalDate from);
}
