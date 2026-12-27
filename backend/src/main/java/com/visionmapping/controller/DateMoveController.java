package com.visionmapping.controller;

import com.visionmapping.dto.request.DateMoveRequests;
import com.visionmapping.dto.response.DateMoveResponse;
import com.visionmapping.service.MoveDatesService;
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

/** V112 (FR-112-08): move the dates of a branch, or set several at once, with a preview and Undo. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/date-moves", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Date moves", description = "Move dates of a dream, goal, step or task, all or nothing")
public class DateMoveController {

    private final MoveDatesService service;

    @Operation(summary = "Show what a move would change; nothing is saved")
    @PostMapping(value = "/preview", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DateMoveResponse> previewDateMove(@Valid @RequestBody DateMoveRequests.Move request) {
        return ResponseEntity.ok(service.preview(request));
    }

    @Operation(summary = "Save a move, all of it or nothing")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DateMoveResponse> moveDates(@Valid @RequestBody DateMoveRequests.Move request) {
        return ResponseEntity.ok(service.move(request));
    }

    @Operation(summary = "Set several dates at once, all of them or none")
    @PostMapping(value = "/dates", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DateMoveResponse> setDates(@Valid @RequestBody DateMoveRequests.Dates request) {
        return ResponseEntity.ok(service.setDates(request));
    }

    @Operation(summary = "Undo a move; a date changed again since is left as it is and named")
    @PostMapping(value = "/undo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DateMoveResponse.MoveUndone> undoDateMove(@Valid @RequestBody DateMoveRequests.UndoMove request) {
        return ResponseEntity.ok(service.undo(request));
    }
}
