package com.visionmapping.repository;

import com.visionmapping.entity.BehaviourBlock;
import com.visionmapping.entity.enums.BehaviourResult;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V92 (FR-92-22, FR-92-25): blocks of summary numbers, kept 14 days. */
public interface BehaviourBlockRepository extends JpaRepository<BehaviourBlock, Long> {

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from BehaviourBlock b where b.user.id = :userId")
    int deleteByUserId(@Param("userId") Long userId);

    /** NFR-92-09: blocks older than 14 days. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from BehaviourBlock b where b.createdAt < :before")
    int deleteCreatedBefore(@Param("before") Instant before);

    /** NFR-92-05: blocks this session sent since the given time. */
    long countBySessionIdAndCreatedAtAfter(Long sessionId, Instant after);

    /** FR-92-30: this session's blocks that were not learned from, to learn from once the person has verified. */
    List<BehaviourBlock> findBySessionIdAndLearnedFalseAndResultInAndCreatedAtAfterOrderByIdAsc(
            Long sessionId, Collection<BehaviourResult> results, Instant after);

    /** FR-92-04: people with a warning since the given time. */
    @Query("select count(distinct b.user.id) from BehaviourBlock b where b.warning = true and b.createdAt >= :since")
    long countPeopleWarnedSince(@Param("since") Instant since);
}
