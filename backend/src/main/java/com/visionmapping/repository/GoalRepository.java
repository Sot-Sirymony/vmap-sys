package com.visionmapping.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;
import com.visionmapping.entity.Goal;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GoalRepository extends JpaRepository<Goal, Long>, CodedRepository<Goal> {

    List<Goal> findByDream_IdAndUser_Id(Long dreamId, Long userId);

    // V102.1: the parents come with them, so that what is hidden can be told outside a transaction.
    @EntityGraph(attributePaths = "dream.visionArea")
    List<Goal> findByDream_IdAndUser_IdAndArchivedFalse(Long dreamId, Long userId);

    /** Next sort position in a dream: a count, not a load of every sibling. */
    long countByDream_IdAndUser_IdAndArchivedFalse(Long dreamId, Long userId);

    /** V115 (FR-115-04): the last place used under this parent, archived records included; -1 when it has none. */
    @org.springframework.data.jpa.repository.Query("select coalesce(max(r.sortOrder), -1) from Goal r where r.dream.id = :parentId and r.user.id = :userId")
    int lastSortOrder(@org.springframework.data.repository.query.Param("parentId") Long parentId,
                      @org.springframework.data.repository.query.Param("userId") Long userId);

    boolean existsByUser_IdAndArchivedFalseAndMoonshotTrue(Long userId);

    /** V66 (GS-FR-31): goals changed in a period. */
    List<Goal> findByUser_IdAndArchivedFalseAndUpdatedAtBetween(Long userId, java.time.Instant from, java.time.Instant to);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.Goal> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102: every goal under these parents, archived ones included, in one query. */
    java.util.List<com.visionmapping.entity.Goal> findByDream_IdInAndUser_Id(java.util.Collection<Long> parentIds, Long userId);

    /** V102.1: a bulk update, so that hiding is not an edit of the record (BR-102.1-2). */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.data.jpa.repository.Query("update Goal r set r.hidden = :hidden where r.id = :id and r.user.id = :userId")
    int setHidden(@org.springframework.data.repository.query.Param("id") Long id,
                  @org.springframework.data.repository.query.Param("userId") Long userId,
                  @org.springframework.data.repository.query.Param("hidden") boolean hidden);
    @Override
    @EntityGraph(attributePaths = "dream.visionArea")
    List<Goal> findByUser_IdAndArchivedFalse(Long userId);


    /** V130 (FR-130-05): for each parent, the latest target date of its children that are not archived. */
    @Query("select new com.visionmapping.repository.LatestDate(c.dream.id, max(c.targetDate)) from Goal c "
            + "where c.user.id = :userId and c.archived = false and c.dream.id in :parentIds group by c.dream.id")
    List<LatestDate> latestActiveTargetDates(@Param("userId") Long userId, @Param("parentIds") Collection<Long> parentIds);

}
