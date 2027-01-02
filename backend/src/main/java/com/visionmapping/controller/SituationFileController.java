package com.visionmapping.controller;

import com.visionmapping.dto.request.SituationTextRequest;
import com.visionmapping.dto.response.SituationFileResponse;
import com.visionmapping.dto.response.SituationTextResponse;
import com.visionmapping.entity.enums.SituationFileKind;
import com.visionmapping.service.SituationFileService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.FileDownloads;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** V134 (FR-134-09 to 13): my resume and cover letter. Another person's file answers 404. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/current-situation/files", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Current situation files", description = "My kept resume and cover letter")
public class SituationFileController {

    private final SituationFileService service;

    @Operation(summary = "List my kept files, without their content")
    @GetMapping
    public ResponseEntity<List<SituationFileResponse>> mine() {
        return ResponseEntity.ok(service.mine());
    }

    @Operation(summary = "Keep a resume or cover letter; the file before it stays as the earlier version")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<SituationFileResponse>> upload(@RequestParam SituationFileKind kind, @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(service.upload(kind, file));
    }

    @Operation(summary = "Download one of my files")
    @GetMapping(value = "/{id}/content", produces = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<ByteArrayResource> download(@PathVariable @Positive Long id) {
        SituationFileService.Download file = service.download(id);
        return FileDownloads.attachment(file.fileName(), file.content().getByteArray(), file.mediaType());
    }

    @Operation(summary = "Get the text of a Word file as it could be sent to AI")
    @GetMapping("/{id}/text")
    public ResponseEntity<SituationTextResponse> text(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.text(id));
    }

    @Operation(summary = "Get a pasted text as it could be sent to AI")
    @PostMapping(value = "/pasted-text", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SituationTextResponse> pasted(@Valid @RequestBody SituationTextRequest request) {
        return ResponseEntity.ok(service.cleaned(request.text()));
    }

    @Operation(summary = "Delete one of my files for good")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
