package com.visionmapping.repository;

import com.visionmapping.entity.ConnectorDownload;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V73 (FR-73-29 to 31): one-time download links. */
public interface ConnectorDownloadRepository extends JpaRepository<ConnectorDownload, Long> {

    Optional<ConnectorDownload> findByTokenHash(String tokenHash);

    long countByUserIdAndExpiresAtAfter(Long userId, Instant since);

    List<ConnectorDownload> findByExpiresAtBefore(Instant cutoff);
}
