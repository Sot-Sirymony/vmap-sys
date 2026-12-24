package com.visionmapping.repository;

import com.visionmapping.entity.Goal;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GoalRepository extends JpaRepository<Goal, Long>, CodedRepository<Goal> {

    List<Goal> findByDream_IdAndUser_Id(Long dreamId, Long userId);

    List<Goal> findByDream_IdAndUser_IdAndArchivedFalse(Long dreamId, Long userId);

    /** Next sort position in a dream: a count, not a load of every sibling. */
    long countByDream_IdAndUser_IdAndArchivedFalse(Long dreamId, Long userId);

    boolean existsByUser_IdAndArchivedFalseAndMoonshotTrue(Long userId);

    /** V66 (GS-FR-31): goals changed in a period. */
    List<Goal> findByUser_IdAndArchivedFalseAndUpdatedAtBetween(Long userId, java.time.Instant from, java.time.Instant to);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.Goal> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102: every goal under these parents, archived ones included, in one query. */
    java.util.List<com.visionmapping.entity.Goal> findByDream_IdInAndUser_Id(java.util.Collection<Long> parentIds, Long userId);
}
