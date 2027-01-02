package com.visionmapping.repository;

import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.enums.CommunicationStatus;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommunicationMessageRepository extends JpaRepository<CommunicationMessage, Long> {

    List<CommunicationMessage> findByUser_Id(Long userId);

    /** V106: the messages about one obstacle, for its requests. */
    List<CommunicationMessage> findByRelatedObstacle_IdAndArchivedFalse(Long obstacleId);

    Page<CommunicationMessage> findByUser_Id(Long userId, Pageable pageable);

    Page<CommunicationMessage> findByUser_IdAndArchivedFalse(Long userId, Pageable pageable);

    /**
     * One query for the message list: free-text search plus the dropdown filters.
     * Every filter is optional — null means "don't filter on this" — so the page
     * contents and the total count stay correct for any combination of them.
     * Filtering has to happen here rather than in the browser because the client
     * only ever holds one page of rows.
     *
     * The caller passes an already lower-cased term wrapped in % wildcards, or
     * null for no search.
     */
    @Query("""
            select m from CommunicationMessage m
            where m.user.id = :userId
              and (:includeArchived = true or m.archived = false)
              and (:partnerId is null or m.partner.id = :partnerId)
              and (:status is null or m.status = :status)
              and (:obstacleId is null or m.relatedObstacle.id = :obstacleId)
              and (:term is null
                or lower(coalesce(m.subject, '')) like :term
                or lower(coalesce(m.audience, '')) like :term
                or lower(coalesce(m.purpose, '')) like :term
                or lower(coalesce(m.hook, '')) like :term
                or lower(coalesce(m.problem, '')) like :term
                or lower(coalesce(m.request, '')) like :term
                or lower(coalesce(m.benefitToPartner, '')) like :term
                or lower(coalesce(m.expectedOutcome, '')) like :term
                or lower(coalesce(m.messageBody, '')) like :term)
            """)
    Page<CommunicationMessage> findFiltered(
            @Param("userId") Long userId,
            @Param("includeArchived") boolean includeArchived,
            @Param("partnerId") Long partnerId,
            @Param("status") CommunicationStatus status,
            @Param("obstacleId") Long obstacleId,
            @Param("term") String term,
            Pageable pageable);

    /** V15 (AH-FR-67): earlier messages to one partner, newest first; only subjects, dates and statuses are used. */
    List<CommunicationMessage> findTop10ByUser_IdAndPartner_IdAndArchivedFalseOrderByIdDesc(Long userId, Long partnerId);

    /** V15 baselines (AHBO-04): messages in one status, across all participants. */
    long countByArchivedFalseAndStatus(CommunicationStatus status);

    /** V15 baselines (AHBO-04): Sent or Followed Up messages whose follow-up date has passed. */
    long countByArchivedFalseAndStatusInAndFollowUpDateBefore(java.util.Collection<CommunicationStatus> statuses, java.time.LocalDate date);

    /** V38.10: the messages acted on by a task of this step, or by this step itself. V154: a union, so that both indexes are used. */
    @org.springframework.data.jpa.repository.Query("""
            select x from CommunicationMessage x where x.actionStep.id = :stepId
            union
            select x from CommunicationMessage x where x.actionTask.step.id = :stepId
            """)
    java.util.List<com.visionmapping.entity.CommunicationMessage> findActedOnFromStep(@org.springframework.data.repository.query.Param("stepId") Long stepId);

    /** V38.10: the messages acted on by a step of this goal. */
    @org.springframework.data.jpa.repository.Query("select x from CommunicationMessage x join x.actionStep s where s.goal.id = :goalId")
    java.util.List<com.visionmapping.entity.CommunicationMessage> findActedOnByStepsOfGoal(@org.springframework.data.repository.query.Param("goalId") Long goalId);

    /** V55 (FR-55-05): sent messages with a follow-up date, on these tasks or with these ids. */
    @Query("""
            select m from CommunicationMessage m left join m.relatedTask t
            where m.user.id = :userId and m.archived = false and m.followUpDate is not null
              and m.status in (com.visionmapping.entity.enums.CommunicationStatus.SENT,
                               com.visionmapping.entity.enums.CommunicationStatus.FOLLOWED_UP)
              and (t.id in :taskIds or m.id in :messageIds)
            """)
    List<CommunicationMessage> findOpenFollowUps(@Param("userId") Long userId, @Param("taskIds") java.util.Collection<Long> taskIds,
                                                 @Param("messageIds") java.util.Collection<Long> messageIds);

    /** V66 (BR-16): requests saved in a period. */
    long countByUser_IdAndArchivedFalseAndCreatedAtBetween(Long userId, java.time.Instant from, java.time.Instant to);

    /** V81 (FR-81-02): requests sent and waiting for a reply, with their partner, follow-up first. */
    @Query("""
            select m from CommunicationMessage m left join fetch m.partner
            where m.user.id = :userId and m.archived = false
              and m.status in (com.visionmapping.entity.enums.CommunicationStatus.SENT,
                               com.visionmapping.entity.enums.CommunicationStatus.FOLLOWED_UP)
            order by m.followUpDate asc nulls last, m.id
            """)
    List<CommunicationMessage> findWaitingForReply(@Param("userId") Long userId);
}
