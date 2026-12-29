package com.visionmapping.controller;

import com.visionmapping.dto.request.VerseAssistRequest;
import com.visionmapping.dto.response.VerseAssistResponse;
import com.visionmapping.service.ai.VerseAssistService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V136: the Khmer assistant of the Verse Library. It drafts and explains; it saves nothing. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/ai", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "AI verse translation", description = "Saved verses in Khmer")
public class AiVerseController {

    private final VerseAssistService service;

    @Operation(summary = "Draft a saved verse in Khmer, change the draft, or explain a word")
    @PostMapping(value = "/verses/{verseId}/khmer", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VerseAssistResponse> verseKhmer(@PathVariable @Positive Long verseId,
            @Valid @RequestBody VerseAssistRequest request,
            @RequestParam(defaultValue = "en") @Pattern(regexp = "en|km") String language) {
        return ResponseEntity.ok(service.assist(verseId, request, language));
    }
}
