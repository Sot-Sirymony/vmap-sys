package com.visionmapping.repository;

import com.visionmapping.entity.PushDevice;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface PushDeviceRepository extends JpaRepository<PushDevice, Long> {

    List<PushDevice> findByUser_IdOrderByCreatedAtAscIdAsc(Long userId);

    long countByUser_Id(Long userId);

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
