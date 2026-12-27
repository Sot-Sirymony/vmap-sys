package com.visionmapping.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import com.visionmapping.entity.Dream;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DreamRepository extends JpaRepository<Dream, Long>, CodedRepository<Dream> {

    List<Dream> findByVisionArea_IdAndUser_Id(Long visionAreaId, Long userId);

    // V102.1: the parents come with them, so that what is hidden can be told outside a transaction.
    @EntityGraph(attributePaths = "visionArea")
    List<Dream> findByVisionArea_IdAndUser_IdAndArchivedFalse(Long visionAreaId, Long userId);

    /** Next sort position in an area: a count, not a load of every sibling. */
    long countByVisionArea_IdAndUser_IdAndArchivedFalse(Long visionAreaId, Long userId);

    boolean existsByUser_IdAndArchivedFalseAndLetterRankIsNotNull(Long userId);

    boolean existsByUser_IdAndArchivedFalseAndCommittedAtIsNotNull(Long userId);

    /** FR-75: dreams written and ranked. */
    long countByUser_IdAndArchivedFalseAndLetterRankIsNotNull(Long userId);

    /** V112 (FR-112-30): how many dreams rest. */
    long countByUser_IdAndArchivedFalseAndStatus(Long userId, com.visionmapping.entity.enums.DreamStatus status);

    /** V66 (D-66-3): the user's current dream, if any. */
    java.util.Optional<Dream> findFirstByUser_IdAndCurrentTrueAndArchivedFalse(Long userId);

    List<Dream> findByUser_IdAndCurrentTrue(Long userId);

    /** V99 (D-99-5): the dream the person saved first, archived or not. */
    java.util.Optional<Dream> findFirstByUser_IdOrderByCreatedAtAsc(Long userId);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.Dream> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102: every dream under these parents, archived ones included, in one query. */
    java.util.List<com.visionmapping.entity.Dream> findByVisionArea_IdInAndUser_Id(java.util.Collection<Long> parentIds, Long userId);

    /** V102.1: a bulk update, so that hiding is not an edit of the record (BR-102.1-2). */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.data.jpa.repository.Query("update Dream r set r.hidden = :hidden where r.id = :id and r.user.id = :userId")
    int setHidden(@org.springframework.data.repository.query.Param("id") Long id,
                  @org.springframework.data.repository.query.Param("userId") Long userId,
                  @org.springframework.data.repository.query.Param("hidden") boolean hidden);
    @Override
    @EntityGraph(attributePaths = "visionArea")
    List<Dream> findByUser_IdAndArchivedFalse(Long userId);

}
