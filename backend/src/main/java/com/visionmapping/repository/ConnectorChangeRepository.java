package com.visionmapping.repository;

import com.visionmapping.entity.ConnectorChange;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConnectorChangeRepository extends JpaRepository<ConnectorChange, Long> {

    List<ConnectorChange> findByUserIdOrderByChangedAtDescIdDesc(Long userId, Pageable page);

    /** V72.1 (FR-72.1-28): the person's changes since a time, newest first. */
    List<ConnectorChange> findByUserIdAndChangedAtAfterOrderByChangedAtDescIdDesc(Long userId, Instant since, Pageable page);

    Optional<ConnectorChange> findByIdAndUserId(Long id, Long userId);

    /** V83 (FR-83-12): the newest change, to find the one an approved assistant change made. */
    Optional<ConnectorChange> findFirstByUserIdOrderByIdDesc(Long userId);

    /** V83 (FR-83-28): assistant changes since a time, for the admin metrics. */
    List<ConnectorChange> findByAppNameAndChangedAtAfter(String appName, Instant since);

    /** NFR-72.1-04: archives through Claude in the last hour. */
    long countByUserIdAndActionAndChangedAtAfter(Long userId, String action, Instant since);

    /** V72.1 (FR-72.1-27): every change of one applied preview. */
    List<ConnectorChange> findByUserIdAndBatchIdOrderByIdDesc(Long userId, String batchId);

    /** V90 (FR-90-17): what a batch item changed, oldest first. */
    List<ConnectorChange> findByUserIdAndRequestIdOrderByIdAsc(Long userId, String requestId);

    /** V72.1 (BR-72.1-06): later changes to the same record that are not undone. */
    @Query("select c from ConnectorChange c where c.userId = :userId and c.recordKind = :kind and c.recordId = :recordId "
            + "and c.id > :afterId and c.undoneAt is null order by c.id desc")
    List<ConnectorChange> findLaterChanges(@Param("userId") Long userId, @Param("kind") String kind,
                                           @Param("recordId") Long recordId, @Param("afterId") Long afterId);

    /** V72.1 (FR-72.1-33): rows older than 90 days are deleted. */
    @Modifying
    @Query("delete from ConnectorChange c where c.changedAt < :before")
    int deleteOlderThan(@Param("before") Instant before);
}
