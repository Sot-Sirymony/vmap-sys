package com.visionmapping.repository;

import com.visionmapping.entity.HiddenEarlyWarning;
import com.visionmapping.entity.enums.EarlyWarningKind;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HiddenEarlyWarningRepository extends JpaRepository<HiddenEarlyWarning, Long> {

    List<HiddenEarlyWarning> findByUserIdAndDreamId(Long userId, Long dreamId);

    Optional<HiddenEarlyWarning> findByUserIdAndDreamIdAndKind(Long userId, Long dreamId, EarlyWarningKind kind);
}
