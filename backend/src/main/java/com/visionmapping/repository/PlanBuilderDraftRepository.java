package com.visionmapping.repository;

import com.visionmapping.entity.PlanBuilderDraft;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PlanBuilderDraftRepository extends JpaRepository<PlanBuilderDraft, Long> {

    Optional<PlanBuilderDraft> findByUser_IdAndDream_Id(Long userId, Long dreamId);

    /** V111 (FR-111-24): the person's live drafts, newest change first, with their dreams. */
    @Query("select draft from PlanBuilderDraft draft join fetch draft.dream where draft.user.id = :userId and draft.expiresAt > :now"
            + " order by draft.updatedAt desc, draft.id desc")
    List<PlanBuilderDraft> findLive(@Param("userId") Long userId, @Param("now") Instant now);

    /** V113 (FR-113-03): only the day it goes moves; the time of the last change stays as it is. 0 rows without a live draft. */
    @Modifying(clearAutomatically = true)
    @Query("""
            update PlanBuilderDraft draft set draft.expiresAt = :until
            where draft.user.id = :userId and draft.dream.id = :dreamId and draft.expiresAt > :now
            """)
    int keepUntil(@Param("userId") Long userId, @Param("dreamId") Long dreamId, @Param("now") Instant now, @Param("until") Instant until);

    /** V113 (FR-113-07): gives a restored draft the AI requests it had used. A draft save never changes the count. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update PlanBuilderDraft draft set draft.aiRequests = draft.aiRequests + :used where draft.id = :id")
    void addUsedRequests(@Param("id") Long id, @Param("used") int used);

    @Modifying
    @Query("delete from PlanBuilderDraft draft where draft.expiresAt < :now")
    int deleteExpired(@Param("now") Instant now);

    /**
     * V11 (PB-NFR-03): counts one AI request against the live draft for a
     * dream, only while it is under the limit. 0 rows when there is no live
     * draft or the limit is used.
     */
    @Modifying
    @Query("""
            update PlanBuilderDraft draft set draft.aiRequests = draft.aiRequests + 1
            where draft.user.id = :userId and draft.dream.id = :dreamId and draft.expiresAt > :now and draft.aiRequests < :limit
            """)
    int useOneRequest(@Param("userId") Long userId, @Param("dreamId") Long dreamId, @Param("now") Instant now, @Param("limit") int limit);
}
