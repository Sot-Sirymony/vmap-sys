package com.visionmapping.repository;

import com.visionmapping.entity.FollowUpEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

/** V44 (NFR-07): the follow-up audit trail. */
public interface FollowUpEventRepository extends JpaRepository<FollowUpEvent, Long> {

    List<FollowUpEvent> findByUserIdOrderByCreatedAtAscIdAsc(Long userId);
}
