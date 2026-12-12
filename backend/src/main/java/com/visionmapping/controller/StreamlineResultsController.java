package com.visionmapping.controller;

import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.service.StreamlineResults;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V45 (FR-45-03): what the signed-in user's Streamline reviews achieved. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/streamline-results", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Streamline results", description = "What your Streamline reviews removed, and whether work got faster")
public class StreamlineResultsController {

    private final StreamlineResults results;

    @Operation(summary = "Get my Streamline results")
    @GetMapping
    public ResponseEntity<StreamlineResponses.Results> mine() {
        return ResponseEntity.ok(results.mine());
    }
}
