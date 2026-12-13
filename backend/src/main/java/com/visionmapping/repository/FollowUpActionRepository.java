package com.visionmapping.repository;

import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.enums.FollowUpSourceType;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V42: follow-up actions, always for one user. */
public interface FollowUpActionRepository extends JpaRepository<FollowUpAction, Long> {

    /** One source's actions, oldest first, with their task or step (no N+1). */
    @Query("""
            select f from FollowUpAction f
            left join fetch f.task
            left join fetch f.step
            where f.user.id = :userId and f.sourceType = :type and f.sourceId = :sourceId
              and ((:parentId is null and f.parentId is null) or f.parentId = :parentId)
            order by f.createdAt asc, f.id asc
            """)
    List<FollowUpAction> findForSource(@Param("userId") Long userId, @Param("type") FollowUpSourceType type,
            @Param("sourceId") Long sourceId, @Param("parentId") Long parentId);

    /** Every follow-up action of a user, with its task or step, oldest first. */
    @Query("""
            select f from FollowUpAction f
            left join fetch f.task
            left join fetch f.step
            where f.user.id = :userId
            order by f.createdAt asc, f.id asc
            """)
    List<FollowUpAction> findAllForUser(@Param("userId") Long userId);

    /** V55 (FR-55-05): follow-up actions from a message that created these tasks or steps. */
    @Query("""
            select a from FollowUpAction a left join a.task t left join a.step s
            where a.user.id = :userId and a.sourceType = com.visionmapping.entity.enums.FollowUpSourceType.MESSAGE
              and (t.id in :taskIds or s.id in :stepIds)
            """)
    List<FollowUpAction> findFromMessagesFor(@Param("userId") Long userId, @Param("taskIds") java.util.Collection<Long> taskIds,
                                             @Param("stepIds") java.util.Collection<Long> stepIds);
}
