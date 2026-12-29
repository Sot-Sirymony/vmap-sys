package com.visionmapping.repository;

import com.visionmapping.entity.SituationEntry;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SituationEntryRepository extends JpaRepository<SituationEntry, Long> {

    List<SituationEntry> findByUser_IdOrderBySortOrderAscIdAsc(Long userId);
}
