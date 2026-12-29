package com.visionmapping.repository;

import com.visionmapping.entity.CurrentSituation;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CurrentSituationRepository extends JpaRepository<CurrentSituation, Long> {

    Optional<CurrentSituation> findByUser_Id(Long userId);
}
