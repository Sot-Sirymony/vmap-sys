package com.visionmapping.controller;

import com.visionmapping.dto.request.RecordChangeRequests;
import com.visionmapping.dto.response.RecordChangeResponse;
import com.visionmapping.service.RecordChangeService;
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

/** V103 (DL-103-1): change named fields of one or many records, and undo it. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/record-changes", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Record changes", description = "One field of one or many records, with Undo")
public class RecordChangeController {

    private final RecordChangeService service;

    @Operation(summary = "Change one field of up to 100 records; each is saved on its own and answered")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<RecordChangeResponse> applyRecordChanges(@Valid @RequestBody RecordChangeRequests.RecordChangeBatch request) {
        return ResponseEntity.ok(service.apply(request));
    }

    @Operation(summary = "Undo changes; a record changed again since is left as it is and named")
    @PostMapping(value = "/undo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<RecordChangeResponse> undoRecordChanges(@Valid @RequestBody RecordChangeRequests.RecordUndo request) {
        return ResponseEntity.ok(service.undo(request));
    }
}
