package com.visionmapping.controller;

import com.visionmapping.dto.request.PlanNothingNeededRequest;
import com.visionmapping.dto.response.PlanStatusResponse;
import com.visionmapping.dto.response.PlanStatusResponse.Summary;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import com.visionmapping.service.PlanStatusService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;

@RestController
@RequestMapping(value = ApiPaths.V1 + "/plan-status", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Plan status", description = "A dream plan's status")
public class PlanStatusController {

    private final PlanStatusService service;

    @Operation(summary = "List every active dream's core plan count (V54 dream switcher)")
    @GetMapping
    public ResponseEntity<List<Summary>> summaries() {
        return ResponseEntity.ok(service.summaries());
    }

    @Operation(summary = "Get a dream plan's status")
    @GetMapping("/{dreamId}")
    public ResponseEntity<PlanStatusResponse> get(@PathVariable @Positive Long dreamId) {
        return ResponseEntity.ok(service.statusFor(dreamId));
    }

    @Operation(summary = "Mark Resources needed or People as nothing needed for now (V54)")
    @PutMapping(value = "/{dreamId}/nothing-needed", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PlanStatusResponse> chooseNothingNeeded(@PathVariable @Positive Long dreamId,
                                                                  @Valid @RequestBody PlanNothingNeededRequest request) {
        return ResponseEntity.ok(service.chooseNothingNeeded(dreamId, request));
    }

    @Operation(summary = "Take back a nothing needed for now choice (V54)")
    @DeleteMapping("/{dreamId}/nothing-needed")
    public ResponseEntity<Void> clearNothingNeeded(@PathVariable @Positive Long dreamId,
                                                   @RequestParam @Pattern(regexp = "RESOURCES|PEOPLE") String row) {
        service.clearNothingNeeded(dreamId, row);
        return ResponseEntity.noContent().build();
    }
}
