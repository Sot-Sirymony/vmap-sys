package com.visionmapping.repository;

import com.visionmapping.entity.PlanBatchItem;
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

public interface PlanBatchItemRepository extends JpaRepository<PlanBatchItem, Long> {

    /** What the order rules need of an item, without its texts. */
    record Step(Long id, int rowNo, PlanBatchItem.State state, String lane, boolean exclusive, String dependsOn,
                Instant nextTryAt, Instant leaseUntil) {
    }

    /** One count of a batch: how many items of a kind and action are in a state. */
    record Count(Long batchId, String action, String kind, PlanBatchItem.State state, PlanBatchItem.FailureKind failureKind,
                 long items) {
    }

    List<PlanBatchItem> findByBatchIdOrderByRowNo(Long batchId);

    @Query("select new com.visionmapping.repository.PlanBatchItemRepository$Step(i.id, i.rowNo, i.state, i.lane, i.exclusive, "
            + "i.dependsOn, i.nextTryAt, i.leaseUntil) from PlanBatchItem i where i.batchId = :batchId order by i.rowNo")
    List<Step> steps(@Param("batchId") Long batchId);

    @Query("select new com.visionmapping.repository.PlanBatchItemRepository$Count(i.batchId, i.action, i.kind, i.state, "
            + "i.failureKind, count(i)) from PlanBatchItem i where i.batchId in :batchIds "
            + "group by i.batchId, i.action, i.kind, i.state, i.failureKind")
    List<Count> counts(@Param("batchIds") Collection<Long> batchIds);

    /** Taken with a token; an item whose lease ran out (a stopped server) may be taken again. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PlanBatchItem i set i.state = com.visionmapping.entity.PlanBatchItem.State.RUNNING, i.claimToken = :token, "
            + "i.leaseUntil = :lease, i.tries = i.tries + 1, i.nextTryAt = null, i.updatedAt = :now, "
            + "i.startedAt = coalesce(i.startedAt, :now) where i.id = :id and (i.state in :claimable "
            + "or (i.state = com.visionmapping.entity.PlanBatchItem.State.RUNNING and i.leaseUntil < :now))")
    int claim(@Param("id") Long id, @Param("token") String token, @Param("lease") Instant lease, @Param("now") Instant now,
              @Param("claimable") Collection<PlanBatchItem.State> claimable);

    /** The claimed item, locked while it is saved; empty when another worker took it over. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from PlanBatchItem i where i.id = :id and i.claimToken = :token "
            + "and i.state = com.visionmapping.entity.PlanBatchItem.State.RUNNING")
    Optional<PlanBatchItem> lockClaimed(@Param("id") Long id, @Param("token") String token);

    @Query("select min(i.nextTryAt) from PlanBatchItem i where i.state = com.visionmapping.entity.PlanBatchItem.State.RETRYING")
    Optional<Instant> nextTry();

    List<PlanBatchItem> findByBatchIdIn(Collection<Long> batchIds);
}
