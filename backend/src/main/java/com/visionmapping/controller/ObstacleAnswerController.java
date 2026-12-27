package com.visionmapping.controller;

import com.visionmapping.dto.request.AnswerRequest;
import com.visionmapping.dto.request.AnswerUndo;
import com.visionmapping.dto.response.AnswerResponse;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.service.RequestAnswerService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V106 (FR-106-01): "They answered", for a person asked on an obstacle. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/obstacles", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Obstacles")
public class ObstacleAnswerController {

    private final RequestAnswerService service;

    @Operation(summary = "Write down the answer of a person on an obstacle")
    @PostMapping(value = "/{obstacleId}/helpers/{helperId}/answer", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<AnswerResponse> answer(@PathVariable @Positive Long obstacleId, @PathVariable @Positive Long helperId,
            @Valid @RequestBody AnswerRequest request) {
        return ResponseEntity.ok(service.answerHelper(obstacleId, helperId, request));
    }

    @Operation(summary = "Undo the answer of a person on an obstacle")
    @PostMapping(value = "/{obstacleId}/helpers/{helperId}/answer/undo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> undo(@PathVariable @Positive Long obstacleId, @PathVariable @Positive Long helperId,
            @Valid @RequestBody AnswerUndo undo) {
        if (!Objects.equals(obstacleId, undo.obstacleId()) || !Objects.equals(helperId, undo.helperId())) {
            throw new BusinessRuleException(CommunicationMessageController.OTHER_REQUEST);
        }
        service.undo(undo);
        return ResponseEntity.noContent().build();
    }
}
