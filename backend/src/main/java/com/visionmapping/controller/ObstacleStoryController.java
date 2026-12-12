package com.visionmapping.controller;

import com.visionmapping.dto.response.StoryResponse;
import com.visionmapping.service.StoryService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V48 (FR-48-02): an obstacle's story. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/obstacles", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Obstacles", description = "Obstacles on steps and tasks")
public class ObstacleStoryController {

    private final StoryService storyService;

    @Operation(summary = "Read the story of one of your obstacles: helpers, partners, messages, contacts and actions (V48)")
    @GetMapping("/{id}/story")
    public ResponseEntity<StoryResponse> story(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(storyService.story("obstacle", id));
    }
}
