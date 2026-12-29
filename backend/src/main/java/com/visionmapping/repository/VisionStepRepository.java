package com.visionmapping.repository;

import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;
import java.time.LocalDate;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.entity.VisionStep;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VisionStepRepository extends JpaRepository<VisionStep, Long>, CodedRepository<VisionStep> {

    List<VisionStep> findByGoal_IdAndUser_Id(Long goalId, Long userId);

    // V102.1: the parents come with them, so that what is hidden can be told outside a transaction.
    @EntityGraph(attributePaths = "goal.dream.visionArea")
    List<VisionStep> findByGoal_IdAndUser_IdAndArchivedFalse(Long goalId, Long userId);

    /** V115 (FR-115-04): the last place used under this parent, archived records included; 0 when it has none. */
    @org.springframework.data.jpa.repository.Query("select coalesce(max(r.sequenceNumber), 0) from VisionStep r where r.goal.id = :parentId and r.user.id = :userId")
    int lastSequenceNumber(@org.springframework.data.repository.query.Param("parentId") Long parentId,
                      @org.springframework.data.repository.query.Param("userId") Long userId);

    /** V115: the steps that start after this one. */
    List<VisionStep> findByStartsAfter_IdAndUser_Id(Long stepId, Long userId);

    /** V38.6: whether a goal's progress comes from its steps. */
    long countByGoal_IdAndUser_IdAndArchivedFalse(Long goalId, Long userId);

    /** The goal-level counterpart of {@link TaskItemRepository#rollUpForStep}. */
    @Query("""
            select new com.visionmapping.repository.ProgressRollup(
                count(s), coalesce(sum(s.progressPercent), 0),
                count(case when s.status = com.visionmapping.entity.enums.WorkStatus.COMPLETED then 1 end))
            from VisionStep s
            where s.goal.id = :goalId and s.user.id = :userId and s.archived = false
            """)
    ProgressRollup rollUpForGoal(@Param("goalId") Long goalId, @Param("userId") Long userId);

    /** FR-67: work due on the date or already overdue, with the dream it serves. */
    @Query("""
            select i from VisionStep i join fetch i.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and g.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED
              and i.targetDate <= :date and i.status not in :excluded
            """)
    List<VisionStep> findDueForDailyPlan(@Param("userId") Long userId, @Param("date") LocalDate date, @Param("excluded") List<WorkStatus> excluded);

    boolean existsByUser_IdAndArchivedFalseAndTargetDateIsNotNull(Long userId);

    /** FR-75: steps planned for a window of days. */
    List<VisionStep> findByUser_IdAndArchivedFalseAndTargetDateBetween(Long userId, LocalDate from, LocalDate to);

    /** FR-77: the last time the user touched a step. */
    @Query("select max(s.updatedAt) from VisionStep s where s.user.id = :userId")
    java.time.Instant findLastUpdatedAt(@Param("userId") Long userId);

    /** Steps from before FR-64 that still have no date, shown as a prompt on Today. */
    long countByUser_IdAndArchivedFalseAndTargetDateIsNull(Long userId);

    /** V112 (FR-112-22, FR-112-30): the undated steps Today names; finished ones and paused dreams are left out. */
    @Query("""
            select count(s) from VisionStep s where s.user.id = :userId and s.archived = false and s.targetDate is null
              and s.status <> com.visionmapping.entity.enums.WorkStatus.COMPLETED
              and s.goal.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED
            """)
    long countOpenWithoutDate(@Param("userId") Long userId);

    /** V52 (FR-52-22): work completed within a day (from inclusive, to exclusive), for "Done today". */
    @Query("""
            select i from VisionStep i join fetch i.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and i.status = com.visionmapping.entity.enums.WorkStatus.COMPLETED
              and i.completedAt >= :from and i.completedAt < :to
            order by i.completedAt
            """)
    List<VisionStep> findCompletedBetween(@Param("userId") Long userId, @Param("from") java.time.Instant from, @Param("to") java.time.Instant to);

    /** V52 (FR-52-16): the first open work due after a date, for an empty day's "Next due". */
    @Query("""
            select i from VisionStep i join fetch i.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and g.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED
              and i.targetDate > :date and i.status not in :excluded and
            """ + InView.OWN_STEP_I + """

            order by i.targetDate, i.id
            """)
    List<VisionStep> findDueAfter(@Param("userId") Long userId, @Param("date") LocalDate date,
                                @Param("excluded") List<WorkStatus> excluded, org.springframework.data.domain.Pageable page);

    /**
     * V55 (FR-55-01 to 05): open work in motion: due by {@code until} (late, due,
     * waiting, stuck or coming up), or In progress whatever its date.
     * V111 (FR-111-09): or planned for {@code week}.
     */
    @Query("""
            select i from VisionStep i join fetch i.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and g.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED and i.status not in :excluded
              and (i.targetDate <= :until or i.status = com.visionmapping.entity.enums.WorkStatus.IN_PROGRESS or i.plannedWeek = :week)
            """)
    List<VisionStep> findInMotion(@Param("userId") Long userId, @Param("until") LocalDate until, @Param("week") LocalDate week,
                                @Param("excluded") List<WorkStatus> excluded);

    /** V55 (FR-55-07): the user's own items by id, with the dream they serve, for Focus. */
    @Query("""
            select i from VisionStep i join fetch i.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and i.id in :ids
            """)
    List<VisionStep> findOwnWithDream(@Param("userId") Long userId, @Param("ids") java.util.Collection<Long> ids);

    /** V66 (GS-FR-12, BR-07): the current dream's active steps, with their goals. */
    @Query("select s from VisionStep s join fetch s.goal g where s.user.id = :userId and g.dream.id = :dreamId"
            + " and s.archived = false and g.archived = false")
    List<VisionStep> findActiveForDream(@Param("userId") Long userId, @Param("dreamId") Long dreamId);

    /** V66 (BR-08): the steps planned for one week. */
    List<VisionStep> findByUser_IdAndArchivedFalseAndPlannedWeek(Long userId, java.time.LocalDate plannedWeek);

    /** V111 (FR-111-22): the steps planned for any of these weeks, read at once. */
    List<VisionStep> findByUser_IdAndArchivedFalseAndPlannedWeekIn(Long userId, java.util.Collection<java.time.LocalDate> plannedWeeks);

    /** V81 (FR-81-02): the user's steps in one status, for the review's "What is stuck". */
    List<VisionStep> findByUser_IdAndArchivedFalseAndStatus(Long userId, com.visionmapping.entity.enums.WorkStatus status);

    /** V87 (NFR-87-10): a reminder's link reaches only its own person's record. */
    java.util.Optional<VisionStep> findByIdAndUser_Id(Long id, Long userId);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.VisionStep> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102: every step under these parents, archived ones included, in one query. */
    java.util.List<com.visionmapping.entity.VisionStep> findByGoal_IdInAndUser_Id(java.util.Collection<Long> parentIds, Long userId);

    /** V102.1: a bulk update, so that hiding is not an edit of the record (BR-102.1-2). */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.data.jpa.repository.Query("update VisionStep r set r.hidden = :hidden where r.id = :id and r.user.id = :userId")
    int setHidden(@org.springframework.data.repository.query.Param("id") Long id,
                  @org.springframework.data.repository.query.Param("userId") Long userId,
                  @org.springframework.data.repository.query.Param("hidden") boolean hidden);
    @Override
    @EntityGraph(attributePaths = "goal.dream.visionArea")
    List<VisionStep> findByUser_IdAndArchivedFalse(Long userId);


    /** V130 (FR-130-05): for each parent, the latest target date of its children that are not archived. */
    @Query("select new com.visionmapping.repository.LatestDate(c.goal.id, max(c.targetDate)) from VisionStep c "
            + "where c.user.id = :userId and c.archived = false and c.goal.id in :parentIds group by c.goal.id")
    List<LatestDate> latestActiveTargetDates(@Param("userId") Long userId, @Param("parentIds") Collection<Long> parentIds);

}
