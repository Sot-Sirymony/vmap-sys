package com.visionmapping.repository;

import com.visionmapping.entity.VisionArea;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VisionAreaRepository extends JpaRepository<VisionArea, Long>, CodedRepository<VisionArea> {

    /** Next sort position among the user's areas: a count, not a load of every area. */
    long countByUser_IdAndArchivedFalse(Long userId);

    /** V102 (FR-102-02): the records of this user that one action archived together. */
    java.util.List<com.visionmapping.entity.VisionArea> findByUser_IdAndArchiveGroup(Long userId, String archiveGroup);
}
