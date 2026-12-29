package com.visionmapping.controller;

import com.visionmapping.dto.request.SituationReadRequest;
import com.visionmapping.dto.response.SituationProposalsResponse;
import com.visionmapping.service.ai.SituationAiService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V134 (FR-134-13, FR-134-14): AI help with My situation. It proposes; it saves nothing. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/ai/current-situation", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "AI current situation", description = "AI help with what I have today")
public class AiSituationController {

    private final SituationAiService service;

    @Operation(summary = "Find facts in the text of my resume or cover letter")
    @PostMapping(value = "/read", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SituationProposalsResponse> read(@Valid @RequestBody SituationReadRequest request,
                                                           @RequestParam(defaultValue = "en") @Pattern(regexp = "en|km") String language) {
        return ResponseEntity.ok(service.read(request, language));
    }
}
