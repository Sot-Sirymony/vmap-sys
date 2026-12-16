package com.visionmapping.repository;

import com.visionmapping.entity.ChainFullCheck;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V66: ChainFullCheck rows, always read through the owner's id (GS-FR-01). */
public interface ChainFullCheckRepository extends JpaRepository<ChainFullCheck, Long> {

    List<ChainFullCheck> findByUser_Id(Long userId);

    List<ChainFullCheck> findByUser_IdOrderByTakenOnDescIdDesc(Long userId);
}
