package com.visionmapping.repository;

import com.visionmapping.entity.Dream;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DreamRepository extends JpaRepository<Dream, Long>, CodedRepository<Dream> {

    List<Dream> findByVisionArea_IdAndUser_Id(Long visionAreaId, Long userId);

    List<Dream> findByVisionArea_IdAndUser_IdAndArchivedFalse(Long visionAreaId, Long userId);

    /** Next sort position in an area: a count, not a load of every sibling. */
    long countByVisionArea_IdAndUser_IdAndArchivedFalse(Long visionAreaId, Long userId);

    boolean existsByUser_IdAndArchivedFalseAndLetterRankIsNotNull(Long userId);

    boolean existsByUser_IdAndArchivedFalseAndCommittedAtIsNotNull(Long userId);

    /** FR-75: dreams written and ranked. */
    long countByUser_IdAndArchivedFalseAndLetterRankIsNotNull(Long userId);

    /** V66 (D-66-3): the user's current dream, if any. */
    java.util.Optional<Dream> findFirstByUser_IdAndCurrentTrueAndArchivedFalse(Long userId);

    List<Dream> findByUser_IdAndCurrentTrue(Long userId);

    /** V99 (D-99-5): the dream the person saved first, archived or not. */
    java.util.Optional<Dream> findFirstByUser_IdOrderByCreatedAtAsc(Long userId);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.Dream> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102: every dream under these parents, archived ones included, in one query. */
    java.util.List<com.visionmapping.entity.Dream> findByVisionArea_IdInAndUser_Id(java.util.Collection<Long> parentIds, Long userId);
}
