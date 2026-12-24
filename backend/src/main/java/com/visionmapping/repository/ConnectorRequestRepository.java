package com.visionmapping.repository;

import com.visionmapping.entity.ConnectorRequest;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConnectorRequestRepository extends JpaRepository<ConnectorRequest, Long> {

    Optional<ConnectorRequest> findByUserIdAndRequestId(Long userId, String requestId);

    @Modifying
    @Query("delete from ConnectorRequest r where r.createdAt < :before")
    int deleteOlderThan(@Param("before") Instant before);
}
