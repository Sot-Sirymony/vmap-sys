package com.visionmapping.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import com.visionmapping.entity.Obstacle;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ObstacleRepository extends JpaRepository<Obstacle, Long>, UserScopedRepository<Obstacle> {

    /** FR-73: anything recorded as missing for this dream or the work under it. */
    @Query("""
            select count(o) > 0 from Obstacle o
            left join o.relatedGoal g
            left join o.relatedStep s
            left join s.goal sg
            left join o.relatedTask t
            left join t.step ts
            left join ts.goal tg
            where o.user.id = :userId and o.archived = false
              and (o.relatedDream.id = :dreamId or g.dream.id = :dreamId
                   or sg.dream.id = :dreamId or tg.dream.id = :dreamId)
            """)
    boolean existsForDreamTree(@Param("userId") Long userId, @Param("dreamId") Long dreamId);

    /**
     * V77 (FR-77-13): the user's open obstacles that hold up work, on a Blocked task, or on a Blocked step
     * when the obstacle sits on the step itself.
     */
    @Query("""
            select count(o) from Obstacle o
            left join o.relatedTask t
            left join o.relatedStep s
            where o.user.id = :userId and o.archived = false and o.status in :open
              and ((t is not null and t.archived = false and t.status = :blocked)
                   or (t is null and s is not null and s.archived = false and s.status = :blocked))
            """)
    long countBlocking(@Param("userId") Long userId,
            @Param("open") java.util.Collection<com.visionmapping.entity.enums.ObstacleStatus> open,
            @Param("blocked") com.visionmapping.entity.enums.WorkStatus blocked);

    /** V15 baselines (AHBO-03): obstacles in one status, across all participants. */
    long countByArchivedFalseAndStatus(com.visionmapping.entity.enums.ObstacleStatus status);

    /** V15 baselines (AHBO-03): open obstacles with a root cause, a solution or a linked task. */
    @Query("""
            select count(o) from Obstacle o
            where o.archived = false and o.status = :status
              and ((o.rootCause is not null and o.rootCause <> '') or (o.solution is not null and o.solution <> '')
                   or o.relatedTask is not null)
            """)
    long countWithPlan(@Param("status") com.visionmapping.entity.enums.ObstacleStatus status);

    /** V17 BL-FR-08: obstacles anchored to a task, to re-derive their step, goal and dream after it moves. */
    java.util.List<Obstacle> findByRelatedTask_Id(Long taskId);

    /** V17 BL-FR-08: obstacles anchored to a step (directly or through one of its tasks). */
    java.util.List<Obstacle> findByRelatedStep_Id(Long stepId);

    /** V17 BL-FR-08: anchored obstacles under a goal, to re-derive their dream after the goal moves. */
    @Query("select o from Obstacle o where o.relatedStep.goal.id = :goalId")
    java.util.List<Obstacle> findAnchoredUnderGoal(@Param("goalId") Long goalId);

    /** V42: the obstacles acted on by this step or one of its tasks. V154: a union, so that both indexes are used. */
    @org.springframework.data.jpa.repository.Query("""
            select x from Obstacle x where x.actionStep.id = :stepId
            union
            select x from Obstacle x where x.actionTask.step.id = :stepId
            """)
    java.util.List<com.visionmapping.entity.Obstacle> findActedOnFromStep(@org.springframework.data.repository.query.Param("stepId") Long stepId);

    /** V42: the obstacles acted on by a step of this goal. */
    @org.springframework.data.jpa.repository.Query("select x from Obstacle x join x.actionStep s where s.goal.id = :goalId")
    java.util.List<com.visionmapping.entity.Obstacle> findActedOnByStepsOfGoal(@org.springframework.data.repository.query.Param("goalId") Long goalId);

    /** V44 (FR-31): other open obstacles still on this task. */
    @Query("""
            select count(o) from Obstacle o
            where o.relatedTask.id = :taskId and o.id <> :obstacleId and o.archived = false
              and o.status in (com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
            """)
    long countOtherOpenOnTask(@Param("taskId") Long taskId, @Param("obstacleId") Long obstacleId);

    /** V55 (FR-55-04): open obstacles on these tasks or steps, for the Stuck group's helper status. */
    @Query("""
            select o from Obstacle o left join fetch o.relatedTask t left join fetch o.relatedStep s
            where o.user.id = :userId and o.archived = false
              and o.status in (com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
              and (t.id in :taskIds or s.id in :stepIds)
            order by o.id
            """)
    java.util.List<Obstacle> findOpenForItems(@Param("userId") Long userId, @Param("taskIds") java.util.Collection<Long> taskIds,
                                              @Param("stepIds") java.util.Collection<Long> stepIds);

    /** V81 (FR-81-02): the user's open obstacles with their step or task, for the review's "What is stuck". */
    @Query("""
            select o from Obstacle o left join fetch o.relatedTask left join fetch o.relatedStep
            where o.user.id = :userId and o.archived = false
              and o.status in (com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
            order by o.id
            """)
    java.util.List<Obstacle> findOpenWithAnchor(@Param("userId") Long userId);

    /** V81 (FR-81-19): the user's open obstacles that have no helper yet, for the monthly review's "What is missing". */
    @Query("""
            select o from Obstacle o left join fetch o.relatedDream
            where o.user.id = :userId and o.archived = false
              and o.status in (com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
              and o.helperLinks is empty
            order by o.id
            """)
    java.util.List<Obstacle> findOpenWithoutHelper(@Param("userId") Long userId);

    /** V134 (6.5): the same for one dream, only obstacles on a step or on a task of a step that is still in the plan. */
    @Query("""
            select o from Obstacle o left join o.relatedTask t left join t.step ts left join ts.goal tg left join o.relatedStep s left join s.goal sg
            where o.user.id = :userId and o.archived = false
              and o.status in (com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
              and o.helperLinks is empty
              and ((s.id is not null and s.archived = false and sg.dream.id = :dreamId)
                or (ts.id is not null and t.archived = false and ts.archived = false and tg.dream.id = :dreamId))
            order by o.id
            """)
    java.util.List<Obstacle> findOpenOfDreamWithoutHelper(@Param("userId") Long userId, @Param("dreamId") Long dreamId);
}
