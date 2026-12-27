package com.visionmapping.repository;

import com.visionmapping.entity.PushDevice;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface PushDeviceRepository extends JpaRepository<PushDevice, Long> {

    List<PushDevice> findByUser_IdOrderByCreatedAtAscIdAsc(Long userId);

    /** V118 (FR-118-20): without the ones that stopped. */
    List<PushDevice> findByUser_IdAndStoppedAtIsNullOrderByCreatedAtAscIdAsc(Long userId);

    long countByUser_IdAndStoppedAtIsNull(Long userId);

    boolean existsByUser_IdAndStoppedAtIsNotNull(Long userId);

    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("update PushDevice d set d.stoppedAt = :now, d.updatedAt = :now where d.id = :id and d.stoppedAt is null")
    int stop(@Param("id") Long id, @Param("now") Instant now);

    long deleteByStoppedAtBefore(Instant time);

    /** One browser belongs to the last person who turned it on. */
    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("delete from PushDevice d where d.endpoint = :endpoint")
    int deleteByAddress(@Param("endpoint") String endpoint);

    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("delete from PushDevice d where d.id = :id and d.user.id = :userId")
    int deleteOwn(@Param("id") Long id, @Param("userId") Long userId);

    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("delete from PushDevice d where d.user.id = :userId")
    int deleteAllOf(@Param("userId") Long userId);
}
