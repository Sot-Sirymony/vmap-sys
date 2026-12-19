package com.visionmapping.service.connector;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.ConnectorDownload;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.repository.ConnectorDownloadRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;

/** V73 (FR-73-29 to 31): one-time download links. */
class ConnectorDownloadServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-20T08:00:00Z");

    @TempDir
    Path folder;

    private ConnectorDownloadRepository repository;
    private SecurityEventService events;
    private ConnectorDownloadService service;

    @BeforeEach
    void setUp() {
        repository = mock(ConnectorDownloadRepository.class);
        events = mock(SecurityEventService.class);
        ConnectorProperties properties = new ConnectorProperties("https://vms.example.com/", "https://app.example.com",
                "https://claude.ai/api/mcp/auth_callback", 15, 90);
        service = new ConnectorDownloadService(repository, properties, events, Clock.fixed(NOW, ZoneOffset.UTC),
                folder.resolve("downloads").toString());
    }

    @Test
    void aFileIsOfferedOnceAndOnlyItsHashIsKept() throws Exception {
        ArgumentCaptor<ConnectorDownload> saved = ArgumentCaptor.forClass(ConnectorDownload.class);
        ConnectorDownloadService.Link link = service.offer(7L, "plan.xlsx", "application/x", "hello".getBytes(StandardCharsets.UTF_8));
        verify(repository).save(saved.capture());
        String token = link.url().substring(link.url().lastIndexOf('/') + 1);
        assertThat(link.url()).startsWith("https://vms.example.com/api/v1/connector/downloads/");
        assertThat(link.expiresAt()).isEqualTo(NOW.plus(ConnectorDownloadService.LINK_LIFETIME));
        ConnectorDownload download = saved.getValue();
        assertThat(download.getTokenHash()).isEqualTo(ConnectorSecrets.sha256Hex(token)).doesNotContain(token);
        assertThat(Files.readString(Path.of(download.getFilePath()))).isEqualTo("hello");

        when(repository.findByTokenHash(download.getTokenHash())).thenReturn(Optional.of(download));
        ConnectorDownloadService.File file = service.take(token);
        assertThat(new String(file.content(), StandardCharsets.UTF_8)).isEqualTo("hello");
        assertThat(file).isEqualTo(new ConnectorDownloadService.File("plan.xlsx", "application/x", "hello".getBytes(StandardCharsets.UTF_8)));
        assertThat(file.hashCode()).isEqualTo(new ConnectorDownloadService.File("plan.xlsx", "application/x",
                "hello".getBytes(StandardCharsets.UTF_8)).hashCode());
        assertThat(file).hasToString("File[plan.xlsx, 5 bytes]").isNotEqualTo("plan.xlsx");
        assertThat(download.getUsedAt()).isEqualTo(NOW);
        assertThat(Files.exists(Path.of(download.getFilePath()))).isFalse();
        verify(events).recordFor(7L, SecurityEventType.CONNECTOR_FILE_DOWNLOADED, SecurityOutcome.SUCCESS, "plan.xlsx");

        assertThatThrownBy(() -> service.take(token)).isInstanceOf(ResourceNotFoundException.class).hasMessageContaining("already used");
    }

    @Test
    void anExpiredUnknownOrMissingFileIsRefused() {
        ConnectorDownload expired = ConnectorDownload.builder().userId(1L).tokenHash(ConnectorSecrets.sha256Hex("old"))
                .fileName("a.pdf").contentType("application/pdf").filePath(folder.resolve("gone").toString())
                .expiresAt(NOW.minusSeconds(1)).build();
        when(repository.findByTokenHash(ConnectorSecrets.sha256Hex("old"))).thenReturn(Optional.of(expired));
        assertThatThrownBy(() -> service.take("old")).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> service.take("unknown")).isInstanceOf(ResourceNotFoundException.class);

        ConnectorDownload missing = ConnectorDownload.builder().userId(1L).tokenHash(ConnectorSecrets.sha256Hex("lost"))
                .fileName("a.pdf").contentType("application/pdf").filePath(folder.resolve("never-written").toString())
                .expiresAt(NOW.plusSeconds(60)).build();
        when(repository.findByTokenHash(ConnectorSecrets.sha256Hex("lost"))).thenReturn(Optional.of(missing));
        assertThatThrownBy(() -> service.take("lost")).isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("no longer available");
    }

    @Test
    void atMostTenFilesAnHour() {
        when(repository.countByUserIdAndExpiresAtAfter(eq(3L), any())).thenReturn((long) ConnectorDownloadService.MAX_PER_HOUR);
        assertThatThrownBy(() -> service.offer(3L, "a.xlsx", "x", new byte[1])).isInstanceOf(TooManyRequestsException.class);
    }

    @Test
    void endedLinksAndLeftOverFilesAreSwept() throws Exception {
        service.offer(1L, "keep.xlsx", "x", new byte[] {1});
        Path downloads = folder.resolve("downloads");
        try (var kept = Files.list(downloads)) {
            for (Path file : kept.toList()) {
                Files.setLastModifiedTime(file, FileTime.from(NOW));
            }
        }
        Path ended = Files.createTempFile(downloads, "ended-", ".bin");
        Path orphan = Files.createTempFile(downloads, "orphan-", ".bin");
        Files.setLastModifiedTime(orphan, FileTime.from(NOW.minusSeconds(3600)));
        ConnectorDownload old = ConnectorDownload.builder().userId(1L).tokenHash("h").fileName("e").contentType("x")
                .filePath(ended.toString()).expiresAt(NOW.minusSeconds(5)).build();
        when(repository.findByExpiresAtBefore(NOW)).thenReturn(List.of(old));
        assertThat(service.deleteExpired()).isEqualTo(1);
        assertThat(Files.exists(ended)).isFalse();
        assertThat(Files.exists(orphan)).isFalse();
        try (var left = Files.list(downloads)) {
            assertThat(left.count()).isEqualTo(1);
        }
        verify(repository).deleteAll(List.of(old));
        when(repository.findByExpiresAtBefore(NOW)).thenReturn(List.of());
        ConnectorDownloadService empty = new ConnectorDownloadService(repository, new ConnectorProperties("http://x", "http://y",
                "https://claude.ai/api/mcp/auth_callback", 15, 90), events, Clock.fixed(NOW, ZoneOffset.UTC),
                folder.resolve("none").toString());
        assertThat(empty.deleteExpired()).isZero();
        verify(repository, org.mockito.Mockito.never()).countByUserIdAndExpiresAtAfter(anyLong(), eq(null));
    }
}
