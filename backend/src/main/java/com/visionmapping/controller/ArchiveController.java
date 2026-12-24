package com.visionmapping.controller;

import com.visionmapping.dto.request.ArchiveRequests;
import com.visionmapping.dto.response.RestoreResultResponse;
import com.visionmapping.service.ArchiveService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V102: restore that says what came back, "Restore all", and the undo of a restore. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/archive", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Archive", description = "Records archived and restored together")
public class ArchiveController {

    private final ArchiveService service;

    @Operation(summary = "Restore records with what was archived with them, or whole groups, and answer what came back")
    @PostMapping(value = "/restore", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<RestoreResultResponse> restore(@Valid @RequestBody ArchiveRequests.Restore request) {
        return ResponseEntity.ok(service.restore(request));
    }

    @Operation(summary = "Undo a restore: archive exactly the same records again")
    @PostMapping(value = "/undo-restore", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> undoRestore(@Valid @RequestBody ArchiveRequests.UndoRestore request) {
        service.undoRestore(request);
        return ResponseEntity.noContent().build();
    }
}
