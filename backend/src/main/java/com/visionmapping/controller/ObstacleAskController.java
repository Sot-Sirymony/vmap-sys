package com.visionmapping.controller;

import com.visionmapping.dto.request.AskForHelpRequest;
import com.visionmapping.dto.response.AskForHelpResponse;
import com.visionmapping.service.ObstacleAskService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V80 (FR-80-15 to FR-80-17): asks one person for help with an obstacle, and follows up. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/obstacles", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Obstacles", description = "Obstacles on steps and tasks")
public class ObstacleAskController {

    private final ObstacleAskService service;

    @Operation(summary = "Ask one person for help with an obstacle: saves the message, as a draft or as sent")
    @PostMapping(value = "/{id}/ask-for-help", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AskForHelpResponse> askForHelp(@PathVariable @Positive Long id,
                                         @Valid @RequestBody AskForHelpRequest request) {
        return ResponseEntity.ok(service.ask(id, request));
    }
}
