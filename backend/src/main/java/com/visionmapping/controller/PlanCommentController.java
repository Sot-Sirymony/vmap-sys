package com.visionmapping.controller;

import com.visionmapping.dto.request.PlanCommentRequest;
import com.visionmapping.dto.response.PlanCommentResponse;
import com.visionmapping.entity.enums.PlanCommentPlace;
import com.visionmapping.entity.enums.SavedKind;
import com.visionmapping.service.PlanCommentService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.ApiResponses;
import com.visionmapping.web.SavedOnce;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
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

/** V138: a person's own comments on their dreams, goals and steps. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/plan-comments", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Plan comments", description = "A person's own comments on their dreams, goals and steps")
public class PlanCommentController {

    private final PlanCommentService service;

    @Operation(summary = "List the comments on one dream, goal or step, newest first")
    @GetMapping
    public ResponseEntity<List<PlanCommentResponse>> list(@RequestParam PlanCommentPlace place, @RequestParam @Positive Long recordId) {
        return ResponseEntity.ok(service.of(place, recordId));
    }

    @Operation(summary = "Add a comment to a dream, goal or step")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @SavedOnce(SavedKind.PLAN_COMMENT)
    public ResponseEntity<PlanCommentResponse> create(@Valid @RequestBody PlanCommentRequest request) {
        PlanCommentResponse created = service.add(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Get a comment")
    @GetMapping("/{id}")
    public ResponseEntity<PlanCommentResponse> get(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.get(id));
    }

    @Operation(summary = "Remove a comment; it can be restored")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.setArchived(id, true);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Bring back a removed comment")
    @PostMapping("/{id}/restore")
    public ResponseEntity<PlanCommentResponse> restore(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.setArchived(id, false));
    }
}
