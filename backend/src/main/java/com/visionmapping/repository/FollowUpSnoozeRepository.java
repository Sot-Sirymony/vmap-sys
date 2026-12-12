package com.visionmapping.repository;

import com.visionmapping.entity.FollowUpSnooze;
import com.visionmapping.entity.enums.SnoozeRecordType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V48 (FR-48-13): snoozed rows of Follow-ups due, always for one user. */
public interface FollowUpSnoozeRepository extends JpaRepository<FollowUpSnooze, Long> {

    List<FollowUpSnooze> findByUser_Id(Long userId);

    Optional<FollowUpSnooze> findByUser_IdAndRecordTypeAndRecordId(Long userId, SnoozeRecordType recordType, Long recordId);
}
