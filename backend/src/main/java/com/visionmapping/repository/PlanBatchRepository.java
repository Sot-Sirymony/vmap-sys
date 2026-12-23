package com.visionmapping.repository;

import com.visionmapping.entity.PlanBatch;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlanBatchRepository extends JpaRepository<PlanBatch, Long> {

    /** NFR-90-04: always with the person, so a stolen batch id opens nothing. */
    Optional<PlanBatch> findByBatchKeyAndUserId(String batchKey, Long userId);

    /** Only the id, so the row is read fresh once it is locked. */
    @Query("select b.id from PlanBatch b where b.batchKey = :batchKey and b.userId = :userId")
    Optional<Long> idOf(@Param("batchKey") String batchKey, @Param("userId") Long userId);

    @Modifying
    @Query("update PlanBatch b set b.undoneAt = :now where b.id = :id")
    int undone(@Param("id") Long id, @Param("now") Instant now);

    Optional<PlanBatch> findByUserIdAndRequestId(Long userId, String requestId);

    /** Approving, claiming, cancelling and retrying one batch happen one at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from PlanBatch b where b.id = :id")
    Optional<PlanBatch> lock(@Param("id") Long id);

    List<PlanBatch> findByConversationIdAndMessageIdNotNull(Long conversationId);

    List<PlanBatch> findByUserIdAndCreatedAtAfterOrderByIdDesc(Long userId, Instant since);

    /** BR-90-5: the batches being saved, in the order they were approved. */
    @Query("select b from PlanBatch b where b.state in :states order by b.approvedAt, b.id")
    List<PlanBatch> inOrder(@Param("states") Collection<PlanBatch.State> states);

    /** Ended, and the person has not been told yet (FR-90-25, FR-90-27). */
    @Query("select b.id from PlanBatch b where b.finishedAt is not null and b.toldAt is null and b.state in :states")
    List<Long> untold(@Param("states") Collection<PlanBatch.State> states);

    @Modifying
    @Query("update PlanBatch b set b.toldAt = :now where b.id = :id and b.toldAt is null and b.finishedAt is not null")
    int claimTelling(@Param("id") Long id, @Param("now") Instant now);

    @Modifying
    @Query("update PlanBatch b set b.summaryMessageId = :messageId where b.id = :id")
    int saveSummary(@Param("id") Long id, @Param("messageId") Long messageId);

    @Modifying
    @Query("update PlanBatch b set b.watchedAt = :now where b.id = :id")
    int watched(@Param("id") Long id, @Param("now") Instant now);

    @Modifying
    @Query("update PlanBatch b set b.state = com.visionmapping.entity.PlanBatch.State.EXPIRED, b.finishedAt = :now, b.toldAt = :now "
            + "where b.state = com.visionmapping.entity.PlanBatch.State.PLANNED and b.expiresAt < :now")
    int expire(@Param("now") Instant now);

    /** NFR-90-08: technical records, kept 90 days after the batch ended. */
    @Modifying
    @Query("delete from PlanBatch b where b.finishedAt < :before")
    int deleteEndedBefore(@Param("before") Instant before);

    List<PlanBatch> findByApprovedAtGreaterThanEqual(Instant since);
}
