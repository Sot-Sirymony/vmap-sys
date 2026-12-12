package com.visionmapping.controller;

import com.visionmapping.dto.request.FollowUpRequest;
import com.visionmapping.dto.response.FollowUpResponse;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.service.FollowUpService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V42 (FU-FR-03, FU-FR-04): follow-up actions for obstacles, helpers on obstacles, partners and messages. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/follow-ups", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Follow-ups", description = "Tasks and steps that act on an obstacle, helper, partner or message")
public class FollowUpController {

    private final FollowUpService service;
    private final com.visionmapping.service.FollowUpUndoService undoService;

    @Operation(summary = "List follow-up actions, newest first: one source's, or all of them when no source is given")
    @GetMapping
    public ResponseEntity<List<FollowUpResponse>> list(
            @RequestParam(required = false) FollowUpSourceType sourceType,
            @RequestParam(required = false) @Positive Long sourceId,
            @RequestParam(required = false) @Positive Long parentId) {
        if (sourceType == null || sourceId == null) {
            return ResponseEntity.ok(service.all());
        }
        return ResponseEntity.ok(service.forSource(sourceType, sourceId, parentId));
    }

    @Operation(summary = "Add a follow-up task or step for a source")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<FollowUpResponse> create(@Valid @RequestBody FollowUpRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @Operation(summary = "Undo a follow-up just made: deletes its task or step and restores the source (V44 FR-08)")
    @org.springframework.web.bind.annotation.DeleteMapping("/{id}")
    public ResponseEntity<Void> undo(@org.springframework.web.bind.annotation.PathVariable @Positive Long id) {
        undoService.undo(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Record the answer to \"Is it resolved?\" for a follow-up (V44 FR-30, NFR-07)")
    @PostMapping(value = "/{id}/answers", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> answer(@org.springframework.web.bind.annotation.PathVariable @Positive Long id,
                                       @Valid @RequestBody com.visionmapping.dto.request.LoopAnswerRequest request) {
        service.answer(id, request.answer());
        return ResponseEntity.noContent().build();
    }
}
