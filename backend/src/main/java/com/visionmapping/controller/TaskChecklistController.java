package com.visionmapping.controller;

import com.visionmapping.dto.request.ChecklistRequest;
import com.visionmapping.dto.response.ChecklistResponse;
import com.visionmapping.service.TaskChecklistService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V44 (FR-03): a task's checklist ("Task with steps"). */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/tasks", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Task checklists", description = "Ordered checklist items inside a task")
public class TaskChecklistController {

    private final TaskChecklistService service;

    @Operation(summary = "Get a task's checklist")
    @GetMapping("/{id}/checklist")
    public ResponseEntity<ChecklistResponse> get(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.get(id));
    }

    @Operation(summary = "Replace a task's checklist (0 to 10 items, in order)")
    @PutMapping(value = "/{id}/checklist", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ChecklistResponse> replace(@PathVariable @Positive Long id, @Valid @RequestBody ChecklistRequest request) {
        return ResponseEntity.ok(service.replace(id, request));
    }

    @Operation(summary = "Done and total checklist items for each of my tasks that has a checklist")
    @GetMapping("/checklist-counts")
    public ResponseEntity<List<ChecklistResponse.Count>> counts() {
        return ResponseEntity.ok(service.counts());
    }
}
