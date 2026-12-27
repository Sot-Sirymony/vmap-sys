package com.visionmapping.controller;

import com.visionmapping.dto.request.PlanMoveRequests;
import com.visionmapping.dto.response.PlanMoveResponse;
import com.visionmapping.service.PlanMoveService;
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

/** V115 (DL-115-1): move a goal, step or task to another parent, and undo it. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/plan-moves", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Plan moves", description = "Move a goal, step or task to another parent, with Undo")
public class PlanMoveController {

    private final PlanMoveService service;

    @Operation(summary = "Move a goal to another dream, a step to another goal or a task to another step, at the end")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PlanMoveResponse> movePlanItem(@Valid @RequestBody PlanMoveRequests.PlanMove request) {
        return ResponseEntity.ok(service.move(request));
    }

    @Operation(summary = "Undo a move: the old parent, the old place and the removed links come back")
    @PostMapping(value = "/undo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PlanMoveResponse> undoPlanMove(@Valid @RequestBody PlanMoveRequests.PlanMoveUndo request) {
        return ResponseEntity.ok(service.undo(request));
    }
}
