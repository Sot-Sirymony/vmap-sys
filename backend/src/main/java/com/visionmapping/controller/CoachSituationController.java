package com.visionmapping.controller;

import com.visionmapping.dto.response.CoachSituationResponse;
import com.visionmapping.security.Authorities;
import com.visionmapping.service.SituationShareService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V134 (FR-134-34): My situation of a participant, only while they share it with this coach. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/coach/participants/{id}/situation", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('" + Authorities.COACH_COHORTS + "')")
@Tag(name = "Coach", description = "A coach's read-only view of their participants")
public class CoachSituationController {

    private final SituationShareService service;

    @Operation(summary = "Open the situation a participant shared with me")
    @GetMapping
    public ResponseEntity<CoachSituationResponse> situation(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.forCoach(id));
    }
}
