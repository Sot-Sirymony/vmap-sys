package com.visionmapping.repository;

import com.visionmapping.entity.BehaviourConsentEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V92 (FR-92-19): the consent history. */
public interface BehaviourConsentEventRepository extends JpaRepository<BehaviourConsentEvent, Long> {

    List<BehaviourConsentEvent> findByUser_IdOrderByCreatedAtAscIdAsc(Long userId);
}
