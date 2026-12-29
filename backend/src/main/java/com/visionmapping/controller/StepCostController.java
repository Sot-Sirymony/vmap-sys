package com.visionmapping.controller;

import com.visionmapping.dto.request.StepCostRequest;
import com.visionmapping.dto.request.StepPaymentRequest;
import com.visionmapping.dto.response.StepCostResponse;
import com.visionmapping.service.money.DreamMoneyService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V134 phase 4. Amounts are only ever answered here, to their owner (BR-134-1, BR-134-2). */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/steps/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Step cost", description = "What a step costs, for its owner only")
public class StepCostController {

    private final DreamMoneyService service;

    @Operation(summary = "Get what a step costs")
    @GetMapping("/cost")
    public ResponseEntity<StepCostResponse> cost(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.ofStep(id));
    }

    @Operation(summary = "Save a step's estimated cost")
    @PutMapping(value = "/cost", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StepCostResponse> saveCost(@PathVariable @Positive Long id, @Valid @RequestBody StepCostRequest request) {
        return ResponseEntity.ok(service.saveEstimate(id, request.estimatedCost()));
    }

    @Operation(summary = "Mark a step as paid")
    @PutMapping(value = "/payment", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StepCostResponse> pay(@PathVariable @Positive Long id, @Valid @RequestBody StepPaymentRequest request) {
        return ResponseEntity.ok(service.pay(id, request));
    }

    @Operation(summary = "Take back that a step was paid")
    @DeleteMapping("/payment")
    public ResponseEntity<StepCostResponse> undoPayment(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.undoPayment(id));
    }
}
