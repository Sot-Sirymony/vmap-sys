package com.visionmapping.repository;

import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PartnerRepository extends JpaRepository<Partner, Long>, CodedRepository<Partner> {

    Page<Partner> findByUser_Id(Long userId, Pageable pageable);

    /** V48 (FR-48-13): a user's active partners, for Follow-ups due. */
    List<Partner> findByUser_IdAndArchivedFalse(Long userId);

    Page<Partner> findByUser_IdAndArchivedFalse(Long userId, Pageable pageable);

    /**
     * FR-55.3 / BR-44 Gate B: non-archived partners of the given support
     * types linked to the dream itself, or to one of the dream's own
     * non-archived goals. Counting the result size is the "at least two"
     * check.
     */
    @Query("""
            select p from Partner p
            left join p.relatedDream d
            left join p.relatedGoal g
            left join g.dream gd
            where p.user.id = :userId
              and p.archived = false
              and p.supportType in :supportTypes
              and ((d.id = :dreamId)
                or (gd.id = :dreamId and g.archived = false))
            """)
    List<Partner> findCounselorsForDream(
            @Param("userId") Long userId,
            @Param("dreamId") Long dreamId,
            @Param("supportTypes") List<PartnerSupportType> supportTypes);

    /**
     * FR-59.4: any non-archived partner at all (no supportType restriction),
     * linked directly to the dream or via one of its non-archived goals —
     * the same "directly, or via a Goal" linkage FR-55's Gate B already
     * uses, minus the ADVISOR/MENTOR filter.
     */
    @Query("""
            select count(p) > 0 from Partner p
            left join p.relatedDream d
            left join p.relatedGoal g
            left join g.dream gd
            where p.user.id = :userId
              and p.archived = false
              and ((d.id = :dreamId)
                or (gd.id = :dreamId and g.archived = false))
            """)
    boolean existsAnyPartnerForDream(@Param("userId") Long userId, @Param("dreamId") Long dreamId);

    /** FR-59.4: a Goal only ever gets a partner linked to it directly. */
    boolean existsByUser_IdAndRelatedGoal_IdAndArchivedFalse(Long userId, Long goalId);

    /** V17 BL-FR-22: whether a partner is linked to this step. */
    boolean existsByUser_IdAndRelatedStep_IdAndArchivedFalse(Long userId, Long stepId);

    /** Vision Map blocker analysis: whether a partner is linked to this task. */
    boolean existsByUser_IdAndRelatedTask_IdAndArchivedFalse(Long userId, Long taskId);

    /**
     * One query for the partner list: free-text search plus the dropdown filters.
     * Every filter is optional — null means "don't filter on this" — so the page
     * contents and the total count stay correct for any combination of them.
     * Filtering has to happen here rather than in the browser because the client
     * only ever holds one page of rows.
     *
     * The caller passes an already lower-cased term wrapped in % wildcards, or
     * null for no search.
     */
    @Query("""
            select p from Partner p
            where p.user.id = :userId
              and (:includeArchived = true or p.archived = false)
              and (:supportType is null or p.supportType = :supportType)
              and (:status is null or p.status = :status)
              and (:dreamId is null or p.relatedDream.id = :dreamId)
              and (:anyStage = true or p.status in :stageStatuses)
              and (:helpsWith is null or exists (
                select 1 from Helper h where h.partner = p and h.archived = false and h.category = :helpsWith))
              and (:helpStatus is null or exists (
                select 1 from ObstacleHelper l where l.helper.partner = p and l.helper.archived = false
                  and l.helpStatus = :helpStatus and l.obstacle.archived = false and l.obstacle.status in (
                    com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)))
              and (:notLinked = false or not exists (
                select 1 from ObstacleHelper n where n.helper.partner = p and n.helper.archived = false
                  and n.obstacle.archived = false and n.obstacle.status in (
                    com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)))
              and (:term is null
                or lower(coalesce(p.code, '')) like :term
                or lower(coalesce(p.name, '')) like :term
                or lower(coalesce(p.role, '')) like :term
                or lower(coalesce(p.organization, '')) like :term
                or lower(coalesce(p.email, '')) like :term
                or lower(coalesce(p.phone, '')) like :term
                or lower(coalesce(p.strength, '')) like :term
                or lower(coalesce(p.notes, '')) like :term)
            """)
    Page<Partner> findFiltered(
            @Param("userId") Long userId,
            @Param("includeArchived") boolean includeArchived,
            @Param("supportType") PartnerSupportType supportType,
            @Param("status") PartnerStatus status,
            @Param("dreamId") Long dreamId,
            @Param("term") String term,
            @Param("helpsWith") ObstacleType helpsWith,
            @Param("helpStatus") HelpStatus helpStatus,
            @Param("notLinked") boolean notLinked,
            @Param("anyStage") boolean anyStage,
            @Param("stageStatuses") List<PartnerStatus> stageStatuses,
            Pageable pageable);

    boolean existsByUser_IdAndArchivedFalse(Long userId);

    /** FR-75: partners who have said yes. */
    long countByUser_IdAndArchivedFalseAndStatusIn(Long userId, List<PartnerStatus> statuses);

    /** V38.10: the partners acted on by a task of this step, or by this step itself. V154: a union, so that both indexes are used. */
    @org.springframework.data.jpa.repository.Query("""
            select x from Partner x where x.actionStep.id = :stepId
            union
            select x from Partner x where x.actionTask.step.id = :stepId
            """)
    java.util.List<com.visionmapping.entity.Partner> findActedOnFromStep(@org.springframework.data.repository.query.Param("stepId") Long stepId);

    /** V38.10: the partners acted on by a step of this goal. */
    @org.springframework.data.jpa.repository.Query("select x from Partner x join x.actionStep s where s.goal.id = :goalId")
    java.util.List<com.visionmapping.entity.Partner> findActedOnByStepsOfGoal(@org.springframework.data.repository.query.Param("goalId") Long goalId);

    /** V66 (BR-16): partners changed in a period, for the weekly summary. */
    long countByUser_IdAndArchivedFalseAndUpdatedAtBetween(Long userId, java.time.Instant from, java.time.Instant to);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.Partner> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);
}
