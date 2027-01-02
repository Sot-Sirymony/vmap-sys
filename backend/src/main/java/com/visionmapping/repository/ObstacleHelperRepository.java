package com.visionmapping.repository;

import com.visionmapping.entity.ObstacleHelper;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V38 (D-38-3): links between obstacles and helpers. */
public interface ObstacleHelperRepository extends JpaRepository<ObstacleHelper, Long> {

    /** D-38-8: the obstacles one helper is on, archived obstacles left out. */
    @Query("""
            select l from ObstacleHelper l
            join fetch l.obstacle o
            where l.helper.id = :helperId and o.archived = false
            order by o.id
            """)
    List<ObstacleHelper> findActiveByHelperId(@Param("helperId") Long helperId);

    /** D-38-8: the links of many helpers at once, for the list counts. */
    @Query("""
            select l from ObstacleHelper l
            join fetch l.obstacle o
            where l.helper.id in :helperIds and o.archived = false
            """)
    List<ObstacleHelper> findActiveByHelperIds(@Param("helperIds") Collection<Long> helperIds);

    /** V38.5: the active helpers on a user's active obstacles, helper loaded, for the Management Report. */
    @Query("""
            select l from ObstacleHelper l
            join fetch l.helper h
            join l.obstacle o
            where o.user.id = :userId and o.archived = false and h.archived = false
            order by l.id
            """)
    List<ObstacleHelper> findActiveWithHelperByUserId(@Param("userId") Long userId);

    /** V38.9: the links acted on by a task of this step, or by this step itself. V154: a union, so that both indexes are used. */
    @Query("""
            select l from ObstacleHelper l where l.actionStep.id = :stepId
            union
            select l from ObstacleHelper l where l.actionTask.step.id = :stepId
            """)
    List<ObstacleHelper> findActedOnFromStep(@Param("stepId") Long stepId);

    /** V38.9: the links acted on by a step of this goal. */
    @Query("select l from ObstacleHelper l join l.actionStep s where s.goal.id = :goalId")
    List<ObstacleHelper> findActedOnByStepsOfGoal(@Param("goalId") Long goalId);

    /** D-38-9: every link of a participant, for the coach's read-only view. */
    @Query("""
            select l from ObstacleHelper l
            join fetch l.obstacle o
            where o.user.id = :userId and o.archived = false
            """)
    List<ObstacleHelper> findActiveByUserId(@Param("userId") Long userId);

    /** A helper deleted for good takes all its links with it, on archived obstacles too. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ObstacleHelper l where l.helper.id = :helperId")
    int deleteByHelperId(@Param("helperId") Long helperId);

    /** V55 (FR-55-04): every helper link on these obstacles. */
    @Query("select h from ObstacleHelper h where h.obstacle.id in :obstacleIds")
    List<ObstacleHelper> findByObstacleIds(@Param("obstacleIds") Collection<Long> obstacleIds);

    /** V109 (FR-109-18): the links of these people to obstacles that are still open. */
    @Query("""
            select l from ObstacleHelper l
            join fetch l.obstacle o
            join fetch l.helper h
            where h.partner.id in :partnerIds and h.archived = false and o.archived = false and o.status in (
              com.visionmapping.entity.enums.ObstacleStatus.OPEN, com.visionmapping.entity.enums.ObstacleStatus.IN_PROGRESS)
            """)
    List<ObstacleHelper> findOpenOfPartners(@Param("partnerIds") Collection<Long> partnerIds);
}
