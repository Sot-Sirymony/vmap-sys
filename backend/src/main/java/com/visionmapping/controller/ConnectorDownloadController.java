package com.visionmapping.controller;

import com.visionmapping.service.connector.ConnectorDownloadService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.FileDownloads;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V73 (FR-73-29 to 31): the one-time download link Claude gives the person
 * for a file it made. The link itself is the proof: it needs no sign-in,
 * works once, and stops after 10 minutes.
 */
@Tag(name = "Claude connector")
@RestController
@RequestMapping(value = ApiPaths.V1 + "/connector/downloads", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
public class ConnectorDownloadController {

    private final ConnectorDownloadService downloads;

    @Operation(summary = "Download a file Claude made, once")
    @GetMapping(value = "/{token}", produces = {FileDownloads.XLSX, FileDownloads.PDF, MediaType.APPLICATION_JSON_VALUE})
    public ResponseEntity<ByteArrayResource> download(@PathVariable @NotBlank @Size(max = 100) String token) {
        ConnectorDownloadService.File file = downloads.take(token);
        return FileDownloads.attachment(file.fileName(), file.content(), file.contentType());
    }
}
