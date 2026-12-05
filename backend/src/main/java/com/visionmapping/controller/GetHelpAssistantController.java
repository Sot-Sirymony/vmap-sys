package com.visionmapping.controller;

import com.visionmapping.dto.request.GetHelpAssistRequest;
import com.visionmapping.dto.request.GetHelpOutcomeRequest;
import com.visionmapping.dto.response.GetHelpResponses.GetHelpAnswer;
import com.visionmapping.service.ai.GetHelpAssistantService;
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

/**
 * V40 (BRD 40): the Get help assistant inside the four-step Get help dialog.
 * Suggestions only; nothing is saved (D-40-2).
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/ai/get-help", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Get help assistant", description = "AI suggestions for each step of Get help, checked by rules; nothing is saved")
public class GetHelpAssistantController {

    private final GetHelpAssistantService service;

    @Operation(summary = "Ask the Get help assistant for one step's suggestion, or check the request (mode CHECK, no AI)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<GetHelpAnswer> assist(@Valid @RequestBody GetHelpAssistRequest request,
                                                @RequestParam(defaultValue = "en") @Pattern(regexp = "en|km") String language) {
        return ResponseEntity.ok(service.assist(request, language));
    }

    @Operation(summary = "Record what the participant did with a suggestion (used, edited or dismissed)")
    @PostMapping(value = "/outcomes", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> outcome(@Valid @RequestBody GetHelpOutcomeRequest request) {
        service.recordOutcome(request);
        return ResponseEntity.noContent().build();
    }
}
