package com.visionmapping.service.connector;

import com.visionmapping.entity.ConnectorDownload;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.repository.ConnectorDownloadRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V73 (FR-73-29 to 31): one-time download links for files Claude makes for
 * the person. The file waits on disk for 10 minutes; the link is a random
 * 256-bit token kept only as its hash, bound to the person and the file, and
 * works once. At most 10 files an hour per person (NFR-73-05).
 */
@Slf4j
@Service
public class ConnectorDownloadService {

    public static final Duration LINK_LIFETIME = Duration.ofMinutes(10);
    public static final int MAX_PER_HOUR = 10;
    public static final String PATH = "/api/v1/connector/downloads/";

    private final ConnectorDownloadRepository downloads;
    private final ConnectorProperties properties;
    private final SecurityEventService securityEvents;
    private final Clock clock;
    private final Path directory;

    public ConnectorDownloadService(ConnectorDownloadRepository downloads, ConnectorProperties properties,
                                    SecurityEventService securityEvents, Clock clock,
                                    @Value("${app.connector.download-dir:${java.io.tmpdir}/vms-connector-downloads}") String directory) {
        this.downloads = downloads;
        this.properties = properties;
        this.securityEvents = securityEvents;
        this.clock = clock;
        this.directory = Path.of(directory);
    }

    /** A file ready to download, with the link and when it stops working. */
    public record Link(String url, String fileName, Instant expiresAt) {
    }

    /** A downloaded file. */
    public record File(String fileName, String contentType, byte[] content) {

        public File {
            content = content.clone();
        }

        @Override
        public byte[] content() {
            return content.clone();
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof File file && fileName.equals(file.fileName) && contentType.equals(file.contentType)
                    && java.util.Arrays.equals(content, file.content);
        }

        @Override
        public int hashCode() {
            return java.util.Objects.hash(fileName, contentType, java.util.Arrays.hashCode(content));
        }

        @Override
        public String toString() {
            return "File[" + fileName + ", " + content.length + " bytes]";
        }
    }

    /** Keeps a file for one download and answers its link. */
    @Transactional
    public Link offer(Long userId, String fileName, String contentType, byte[] content) {
        Instant now = clock.instant();
        if (downloads.countByUserIdAndExpiresAtAfter(userId, now.minus(Duration.ofHours(1)).plus(LINK_LIFETIME)) >= MAX_PER_HOUR) {
            throw new TooManyRequestsException("At most " + MAX_PER_HOUR + " files an hour through Claude. Try again later, "
                    + "or download it in the app.");
        }
        String token = ConnectorSecrets.newToken();
        Path file;
        try {
            Files.createDirectories(directory);
            file = Files.createTempFile(directory, "download-", ".bin");
            Files.write(file, content);
        } catch (IOException cannot) {
            throw new UncheckedIOException("Cannot keep the file for download", cannot);
        }
        Instant expiresAt = now.plus(LINK_LIFETIME);
        downloads.save(ConnectorDownload.builder()
                .userId(userId)
                .tokenHash(ConnectorSecrets.sha256Hex(token))
                .fileName(fileName.length() <= 200 ? fileName : fileName.substring(fileName.length() - 200))
                .contentType(contentType)
                .filePath(file.toString())
                .expiresAt(expiresAt)
                .build());
        return new Link(properties.issuer() + PATH + token, fileName, expiresAt);
    }

    /** Hands the file over once; a used, expired or unknown link answers 404. */
    @Transactional
    public File take(String token) {
        ConnectorDownload download = downloads.findByTokenHash(ConnectorSecrets.sha256Hex(token))
                .filter(found -> found.getUsedAt() == null && found.getExpiresAt().isAfter(clock.instant()))
                .orElseThrow(() -> new ResourceNotFoundException("This download link has expired or was already used. "
                        + "Ask Claude for a new one."));
        download.setUsedAt(clock.instant());
        Path path = Path.of(download.getFilePath());
        byte[] content;
        try {
            content = Files.readAllBytes(path);
            Files.deleteIfExists(path);
        } catch (IOException gone) {
            throw new ResourceNotFoundException("This file is no longer available. Ask Claude for a new one.");
        }
        securityEvents.recordFor(download.getUserId(), SecurityEventType.CONNECTOR_FILE_DOWNLOADED, SecurityOutcome.SUCCESS,
                download.getFileName());
        return new File(download.getFileName(), download.getContentType(), content);
    }

    /** Removes files and links past their time (ConnectorCleanupJob). */
    @Transactional
    public int deleteExpired() {
        var expired = downloads.findByExpiresAtBefore(clock.instant());
        for (ConnectorDownload download : expired) {
            try {
                Files.deleteIfExists(Path.of(download.getFilePath()));
            } catch (IOException cannot) {
                log.warn("Could not delete an expired download file");
            }
        }
        downloads.deleteAll(expired);
        sweepOrphans(clock.instant().minus(LINK_LIFETIME.multipliedBy(2)));
        return expired.size();
    }

    /** Files left behind without a link (an account deleted while a link was open). */
    private void sweepOrphans(Instant before) {
        if (!Files.isDirectory(directory)) {
            return;
        }
        try (var files = Files.list(directory)) {
            files.filter(file -> {
                try {
                    return Files.getLastModifiedTime(file).toInstant().isBefore(before);
                } catch (IOException unreadable) {
                    return false;
                }
            }).forEach(file -> {
                try {
                    Files.deleteIfExists(file);
                } catch (IOException cannot) {
                    log.warn("Could not delete an old download file");
                }
            });
        } catch (IOException cannot) {
            log.warn("Could not list the download folder");
        }
    }
}
