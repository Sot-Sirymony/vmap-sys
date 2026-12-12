package com.visionmapping.controller;

import com.visionmapping.dto.response.CoachNextActionsResponse;
import com.visionmapping.service.CoachNextActionService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import com.visionmapping.security.Authorities;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V44 (FR-34): a participant's next actions, read-only, for their coach. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/coach/participants", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('" + Authorities.COACH_COHORTS + "')")
@Tag(name = "Coach next actions", description = "A participant's follow-ups, read-only for their coach")
public class CoachNextActionController {

    private final CoachNextActionService service;

    @Operation(summary = "A participant's follow-ups and No next action counts (read-only)")
    @GetMapping("/{id}/next-actions")
    public ResponseEntity<CoachNextActionsResponse> nextActions(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.forParticipant(id));
    }
}
