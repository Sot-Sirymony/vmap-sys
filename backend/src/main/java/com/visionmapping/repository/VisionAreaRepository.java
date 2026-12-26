package com.visionmapping.repository;

import com.visionmapping.entity.VisionArea;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VisionAreaRepository extends JpaRepository<VisionArea, Long>, CodedRepository<VisionArea> {

    /** Next sort position among the user's areas: a count, not a load of every area. */
    long countByUser_IdAndArchivedFalse(Long userId);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.VisionArea> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);

    /** V102.1: a bulk update, so that hiding is not an edit of the record (BR-102.1-2). */
    @org.springframework.data.jpa.repository.Modifying(flushAutomatically = true, clearAutomatically = true)
    @org.springframework.data.jpa.repository.Query("update VisionArea r set r.hidden = :hidden where r.id = :id and r.user.id = :userId")
    int setHidden(@org.springframework.data.repository.query.Param("id") Long id,
                  @org.springframework.data.repository.query.Param("userId") Long userId,
                  @org.springframework.data.repository.query.Param("hidden") boolean hidden);
}
