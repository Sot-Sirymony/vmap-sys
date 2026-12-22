package com.visionmapping.repository;

import com.visionmapping.entity.AssistantToolCall;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssistantToolCallRepository extends JpaRepository<AssistantToolCall, Long> {

    Optional<AssistantToolCall> findByIdAndUserId(Long id, Long userId);

    /** V84 (FR-84-07): a conversation's calls, to show its cards again after a reload. */
    List<AssistantToolCall> findByConversationIdOrderByIdAsc(Long conversationId);

    List<AssistantToolCall> findByMessageIdOrderByIdAsc(Long messageId);

    List<AssistantToolCall> findByRootMessageIdOrderByIdAsc(Long rootMessageId);

    List<AssistantToolCall> findByUserIdAndStatus(Long userId, AssistantToolCall.Status status);

    List<AssistantToolCall> findByStartedAtGreaterThanEqual(Instant since);

    List<AssistantToolCall> findByUserIdAndToolAndStartedAtAfterOrderByIdDesc(Long userId, String tool, Instant since);

    /** FR-83-11: changes nobody answered within 30 minutes. */
    @Modifying
    @Query("update AssistantToolCall c set c.status = com.visionmapping.entity.AssistantToolCall.Status.EXPIRED, "
            + "c.pendingInput = null, c.finishedAt = :now "
            + "where c.status = com.visionmapping.entity.AssistantToolCall.Status.PENDING and c.startedAt < :before")
    int expireOlderThan(@Param("before") Instant before, @Param("now") Instant now);

    /** FR-83-29: the log is kept 90 days. */
    @Modifying
    @Query("delete from AssistantToolCall c where c.startedAt < :before")
    int deleteOlderThan(@Param("before") Instant before);
}
