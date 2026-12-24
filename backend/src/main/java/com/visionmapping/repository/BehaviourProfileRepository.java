package com.visionmapping.repository;

import com.visionmapping.entity.BehaviourProfile;
import com.visionmapping.entity.enums.BehaviourScript;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V92 (FR-92-24 to FR-92-27): a person's usual rhythm, one per script and device. */
public interface BehaviourProfileRepository extends JpaRepository<BehaviourProfile, Long> {

    List<BehaviourProfile> findByUser_IdOrderByIdAsc(Long userId);

    Optional<BehaviourProfile> findByUser_IdAndScriptAndDevice(Long userId, BehaviourScript script, String device);

    long countByUser_Id(Long userId);

    boolean existsByUser_Id(Long userId);

    /** FR-92-17, FR-92-26: blocks go with their profile (ON DELETE CASCADE); deleted here too, so JPA agrees. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from BehaviourProfile p where p.user.id = :userId")
    int deleteByUserId(@Param("userId") Long userId);

    /** D-92-7, NFR-92-09: the people whose profiles were last changed before this time. */
    @Query("select distinct p.user.id from BehaviourProfile p where p.updatedAt < :before")
    List<Long> findUserIdsUnchangedSince(@Param("before") Instant before);
}
