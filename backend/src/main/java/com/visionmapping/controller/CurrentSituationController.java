package com.visionmapping.controller;

import com.visionmapping.dto.request.SituationFieldsRequest;
import com.visionmapping.dto.request.SituationPartRequest;
import com.visionmapping.dto.request.SituationShareRequest;
import com.visionmapping.dto.response.CurrentSituationResponse;
import com.visionmapping.dto.response.SituationShareResponse;
import com.visionmapping.entity.enums.SituationPart;
import com.visionmapping.service.CurrentSituationService;
import com.visionmapping.service.SituationShareService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V134 (FR-134-01 to 07): what a person has today. Private to its owner. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/current-situation", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Current situation", description = "What I have today: work, background, skills, resources and my own fields")
public class CurrentSituationController {

    private final CurrentSituationService service;
    private final SituationShareService shares;

    @Operation(summary = "Get my current situation")
    @GetMapping
    public ResponseEntity<CurrentSituationResponse> mine() {
        return ResponseEntity.ok(service.mine());
    }

    @Operation(summary = "Save one part of my current situation")
    @PutMapping(value = "/parts/{part}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CurrentSituationResponse> savePart(@PathVariable SituationPart part,
                                                             @Valid @RequestBody SituationPartRequest request) {
        return ResponseEntity.ok(service.savePart(part, request));
    }

    @Operation(summary = "Save my own fields, at most 10")
    @PutMapping(value = "/fields", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CurrentSituationResponse> saveFields(@Valid @RequestBody SituationFieldsRequest request) {
        return ResponseEntity.ok(service.saveFields(request));
    }

    @Operation(summary = "Say that my current situation is still right")
    @PostMapping("/still-right")
    public ResponseEntity<CurrentSituationResponse> stillRight() {
        return ResponseEntity.ok(service.stillRight());
    }

    /** FR-134-34: also what the coach would read, so it is seen before it is shared. */
    @Operation(summary = "See whether my coach can read my situation, and what they would read")
    @GetMapping("/share")
    public ResponseEntity<SituationShareResponse> share() {
        return ResponseEntity.ok(shares.status());
    }

    @Operation(summary = "Share my situation with my coach, or stop")
    @PutMapping(value = "/share", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SituationShareResponse> share(@Valid @RequestBody SituationShareRequest request) {
        return ResponseEntity.ok(request.shared() ? shares.share() : shares.stop());
    }
}
