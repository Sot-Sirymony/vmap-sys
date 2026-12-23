package com.visionmapping.repository;

import com.visionmapping.entity.AuthSession;
import com.visionmapping.service.stepup.StepUpAction;
import java.time.Instant;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * V92 (FR-92-09, FR-92-34, FR-92-36): what the behaviour check reads and
 * changes on sessions and "Verify it's you" codes, kept apart from
 * AuthSessionRepository and StepUpChallengeRepository.
 */
public interface BehaviourSessionRepository extends Repository<AuthSession, Long> {

    /** FR-92-09: turning the check off, or back to "Only record", takes away every open request to verify. */
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update AuthSession s set s.behaviourCheckRequiredAt = null where s.behaviourCheckRequiredAt is not null")
    int clearAllRequests();

    /** FR-92-17: a person who pauses or turns the check off is not asked in any of their sessions. */
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update AuthSession s set s.behaviourCheckRequiredAt = null"
            + " where s.user.id = :userId and s.behaviourCheckRequiredAt is not null")
    int clearRequestsOf(@Param("userId") Long userId);

    /** FR-92-36: wrong "Verify it's you" tries for this action in this session since the check asked. */
    @Query("select coalesce(sum(c.attempts), 0) from StepUpChallenge c where c.session.id = :sessionId"
            + " and c.action = :action and c.createdAt >= :since")
    long wrongTriesSince(@Param("sessionId") Long sessionId, @Param("action") StepUpAction action,
                         @Param("since") Instant since);
}
