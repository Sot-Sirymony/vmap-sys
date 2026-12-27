package com.visionmapping.controller;

import com.visionmapping.dto.request.GrowthRequests.EntryTaskRequest;
import com.visionmapping.dto.response.GrowthResponses.EntryTaskResponse;
import com.visionmapping.entity.enums.EntryTaskKind;
import com.visionmapping.service.EntryTaskService;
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

/** V107 (FR-107-14): the task a setback, a criticism, a week's chain action or a fear led to. Its owner only. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/growth/entry-tasks", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Growth logs")
public class EntryTaskController {

    private final EntryTaskService service;

    @Operation(summary = "List the tasks the user's entries of one kind led to (V107)")
    @GetMapping("/{kind}")
    public ResponseEntity<List<EntryTaskResponse>> list(@PathVariable EntryTaskKind kind) {
        return ResponseEntity.ok(service.tasks(kind));
    }

    @Operation(summary = "Remember or forget the task an entry led to (V107)")
    @PutMapping(value = "/{kind}/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> set(@PathVariable EntryTaskKind kind, @PathVariable @Positive Long id,
            @Valid @RequestBody EntryTaskRequest request) {
        service.setTask(kind, id, request.taskId());
        return ResponseEntity.noContent().build();
    }
}
