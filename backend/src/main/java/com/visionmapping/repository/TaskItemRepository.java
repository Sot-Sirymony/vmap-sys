package com.visionmapping.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import java.time.LocalDate;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.entity.TaskItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskItemRepository extends JpaRepository<TaskItem, Long>, CodedRepository<TaskItem> {

    List<TaskItem> findByStep_IdAndUser_Id(Long stepId, Long userId);

    // V102.1: the parents come with them, so that what is hidden can be told outside a transaction.
    @EntityGraph(attributePaths = "step.goal.dream.visionArea")
    List<TaskItem> findByStep_IdAndUser_IdAndArchivedFalse(Long stepId, Long userId);

    /** Every task the user still works on, for the Tasks page's overall order. */
    @EntityGraph(attributePaths = "step.goal.dream.visionArea")
    List<TaskItem> findByUser_IdAndArchivedFalse(Long userId);

    /**
     * The three numbers a step's progress roll-up needs, without loading the
     * tasks. JPQL rather than a native query on purpose: Hibernate flushes
     * pending changes before a JPQL query, so a roll-up that runs straight
     * after a task edit still sees that edit.
     */
    @Query("""
            select new com.visionmapping.repository.ProgressRollup(
                count(t), coalesce(sum(t.progressPercent), 0),
                count(case when t.status = com.visionmapping.entity.enums.WorkStatus.COMPLETED then 1 end))
            from TaskItem t
            where t.step.id = :stepId and t.user.id = :userId and t.archived = false
            """)
    ProgressRollup rollUpForStep(@Param("stepId") Long stepId, @Param("userId") Long userId);

    /** V76 (FR-76-28): the last sort position used in a step, archived tasks included; -1 when it has none. */
    @Query("select coalesce(max(task.sortOrder), -1) from TaskItem task where task.step.id = :stepId and task.user.id = :userId")
    int lastSortOrder(@Param("stepId") Long stepId, @Param("userId") Long userId);

    /** How many live tasks a step has. */
    long countByStep_IdAndUser_IdAndArchivedFalse(Long stepId, Long userId);

    /** FR-67: work due on the date or already overdue, with the dream it serves. */
    @Query("""
            select i from TaskItem i join fetch i.step s join fetch s.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and g.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED
              and i.dueDate <= :date and i.status not in :excluded
            """)
    List<TaskItem> findDueForDailyPlan(@Param("userId") Long userId, @Param("date") LocalDate date, @Param("excluded") List<WorkStatus> excluded);

    /** FR-77: the last time the user touched a task. */
    @Query("select max(t.updatedAt) from TaskItem t where t.user.id = :userId")
    java.time.Instant findLastUpdatedAt(@Param("userId") Long userId);

    /** V52 (FR-52-22): work completed within a day (from inclusive, to exclusive), for "Done today". */
    @Query("""
            select i from TaskItem i join fetch i.step s join fetch s.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and i.status = com.visionmapping.entity.enums.WorkStatus.COMPLETED
              and i.completedAt >= :from and i.completedAt < :to
            order by i.completedAt
            """)
    List<TaskItem> findCompletedBetween(@Param("userId") Long userId, @Param("from") java.time.Instant from, @Param("to") java.time.Instant to);

    /** V52 (FR-52-16): the first open work due after a date, for an empty day's "Next due". */
    @Query("""
            select i from TaskItem i join fetch i.step s join fetch s.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and g.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED
              and i.dueDate > :date and i.status not in :excluded and
            """ + InView.OWN_TASK_I + """

            order by i.dueDate, i.id
            """)
    List<TaskItem> findDueAfter(@Param("userId") Long userId, @Param("date") LocalDate date,
                                @Param("excluded") List<WorkStatus> excluded, org.springframework.data.domain.Pageable page);

    /**
     * V55 (FR-55-01 to 05): open work in motion: due by {@code until} (late, due,
     * waiting, stuck or coming up), or In progress whatever its date.
     * V111 (FR-111-09): or planned for {@code week}.
     */
    @Query("""
            select i from TaskItem i join fetch i.step s join fetch s.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and g.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED and i.status not in :excluded
              and (i.dueDate <= :until or i.status = com.visionmapping.entity.enums.WorkStatus.IN_PROGRESS or i.plannedWeek = :week)
            """)
    List<TaskItem> findInMotion(@Param("userId") Long userId, @Param("until") LocalDate until, @Param("week") LocalDate week,
                                @Param("excluded") List<WorkStatus> excluded);

    /** V55 (FR-55-07): the user's own items by id, with the dream they serve, for Focus. */
    @Query("""
            select i from TaskItem i join fetch i.step s join fetch s.goal g join fetch g.dream
            where i.user.id = :userId and i.archived = false and i.id in :ids
            """)
    List<TaskItem> findOwnWithDream(@Param("userId") Long userId, @Param("ids") java.util.Collection<Long> ids);

    /** V81 (FR-81-02): the user's open work in one status, for the review's "What is stuck". */
    List<TaskItem> findByUser_IdAndArchivedFalseAndStatus(Long userId, com.visionmapping.entity.enums.WorkStatus status);

    /** V81 (FR-81-02): open tasks due before a day (overdue, BR-9), oldest first. */
    List<TaskItem> findByUser_IdAndArchivedFalseAndDueDateBeforeAndStatusNotOrderByDueDateAscIdAsc(Long userId, LocalDate date,
            com.visionmapping.entity.enums.WorkStatus status);

    /** V87 (NFR-87-10): a reminder's link reaches only its own person's record. */
    java.util.Optional<TaskItem> findByIdAndUser_Id(Long id, Long userId);

    /**
     * V87 (FR-87-26): the shortest open task first; one without an estimate comes after those with one.
     * V112 (FR-112-30): not one under a paused dream.
     */
    @Query("""
            select i from TaskItem i where i.user.id = :userId and i.archived = false and i.status not in :excluded
              and i.step.goal.dream.status <> com.visionmapping.entity.enums.DreamStatus.PAUSED and
            """ + InView.OWN_TASK_I + """

            order by i.estimatedHours asc nulls last, i.dueDate asc, i.id asc
            """)
    List<TaskItem> findShortestOpen(@Param("userId") Long userId, @Param("excluded") List<WorkStatus> excluded, org.springframework.data.domain.Pageable page);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.TaskItem> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102: every task under these parents, archived ones included, in one query. */
    java.util.List<com.visionmapping.entity.TaskItem> findByStep_IdInAndUser_Id(java.util.Collection<Long> parentIds, Long userId);

    /** V102.1: a bulk update, so that hiding is not an edit of the record (BR-102.1-2). */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.data.jpa.repository.Query("update TaskItem r set r.hidden = :hidden where r.id = :id and r.user.id = :userId")
    int setHidden(@org.springframework.data.repository.query.Param("id") Long id,
                  @org.springframework.data.repository.query.Param("userId") Long userId,
                  @org.springframework.data.repository.query.Param("hidden") boolean hidden);

    /** V102.1: one page of the tasks that neither their own setting nor a parent's hides. */
    @Query(value = "select t from TaskItem t where t.user.id = :userId and (:includeArchived = true or t.archived = false) and "
            + InView.TASK,
            countQuery = "select count(t) from TaskItem t where t.user.id = :userId and (:includeArchived = true or t.archived = false) and "
            + InView.TASK)
    org.springframework.data.domain.Page<TaskItem> findPageInView(@Param("userId") Long userId,
            @Param("includeArchived") boolean includeArchived, org.springframework.data.domain.Pageable pageable);
}
