package com.visionmapping.controller;

import com.visionmapping.dto.request.DreamMoneyRequest;
import com.visionmapping.dto.request.HideWarningRequest;
import com.visionmapping.dto.response.DreamMoneyResponse;
import com.visionmapping.dto.response.EarlyWarningResponse;
import com.visionmapping.service.money.DreamMoneyService;
import com.visionmapping.service.money.EarlyWarningService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V134 phase 4. Amounts are only ever answered here, to their owner (BR-134-1, BR-134-2). */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/dreams/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Dream money", description = "The money for a dream, and early warnings")
public class DreamMoneyController {

    private final DreamMoneyService service;
    private final EarlyWarningService warnings;

    @Operation(summary = "Get the money of a dream and what its steps cost")
    @GetMapping("/money")
    public ResponseEntity<DreamMoneyResponse> money(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.ofDream(id));
    }

    @Operation(summary = "Save the money for a dream, as it is today")
    @PutMapping(value = "/money", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DreamMoneyResponse> saveMoney(@PathVariable @Positive Long id, @Valid @RequestBody DreamMoneyRequest request) {
        return ResponseEntity.ok(service.saveMoney(id, request));
    }

    @Operation(summary = "List a dream's early warnings")
    @GetMapping("/early-warnings")
    public ResponseEntity<List<EarlyWarningResponse>> earlyWarnings(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(warnings.ofDream(id));
    }

    @Operation(summary = "Hide an early warning until its figures change, or show it again")
    @PutMapping(value = "/early-warnings", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> hideWarning(@PathVariable @Positive Long id, @Valid @RequestBody HideWarningRequest request) {
        warnings.hide(id, request);
        return ResponseEntity.noContent().build();
    }
}
