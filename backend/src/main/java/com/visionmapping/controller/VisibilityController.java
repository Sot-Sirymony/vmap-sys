package com.visionmapping.controller;

import com.visionmapping.dto.request.VisibilityRequest;
import com.visionmapping.dto.response.VisibilityResponse;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.service.VisibilityService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V102.1: the eye icon of the five plan records. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Visibility", description = "Show or hide a plan record; the work is not changed")
public class VisibilityController {

    private final VisibilityService service;

    @Operation(summary = "Show or hide a vision area")
    @PatchMapping(value = "vision-areas/{id}/visibility", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VisibilityResponse> visionArea(@PathVariable @Positive Long id,
            @Valid @RequestBody VisibilityRequest request) {
        return set(ArchivedKind.VISION_AREA, id, request);
    }

    @Operation(summary = "Show or hide a dream")
    @PatchMapping(value = "dreams/{id}/visibility", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VisibilityResponse> dream(@PathVariable @Positive Long id,
            @Valid @RequestBody VisibilityRequest request) {
        return set(ArchivedKind.DREAM, id, request);
    }

    @Operation(summary = "Show or hide a goal")
    @PatchMapping(value = "goals/{id}/visibility", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VisibilityResponse> goal(@PathVariable @Positive Long id,
            @Valid @RequestBody VisibilityRequest request) {
        return set(ArchivedKind.GOAL, id, request);
    }

    @Operation(summary = "Show or hide a step")
    @PatchMapping(value = "steps/{id}/visibility", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VisibilityResponse> step(@PathVariable @Positive Long id,
            @Valid @RequestBody VisibilityRequest request) {
        return set(ArchivedKind.STEP, id, request);
    }

    @Operation(summary = "Show or hide a task")
    @PatchMapping(value = "tasks/{id}/visibility", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VisibilityResponse> task(@PathVariable @Positive Long id,
            @Valid @RequestBody VisibilityRequest request) {
        return set(ArchivedKind.TASK, id, request);
    }

    private ResponseEntity<VisibilityResponse> set(ArchivedKind kind, Long id, VisibilityRequest request) {
        return ResponseEntity.ok(service.setHidden(kind, id, request.hidden()));
    }
}
