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
}
