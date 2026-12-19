package com.visionmapping.repository;

import com.visionmapping.entity.ConnectorPreview;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConnectorPreviewRepository extends JpaRepository<ConnectorPreview, Long> {

    Optional<ConnectorPreview> findByPreviewKeyAndUserId(String previewKey, Long userId);

    /** NFR-72.1-04: open previews per person. */
    long countByUserIdAndAppliedAtIsNullAndExpiresAtAfter(Long userId, Instant now);

    @Modifying
    @Query("delete from ConnectorPreview p where p.expiresAt < :before")
    int deleteExpiredBefore(@Param("before") Instant before);
}
