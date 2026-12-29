package com.visionmapping.controller;

import com.visionmapping.dto.response.PlanNamesResponse;
import com.visionmapping.service.PlanNamesService;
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

@RestController
@RequestMapping(value = ApiPaths.V1 + "/plan-names", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Plan names", description = "Names and links of my plan, for pickers and filters")
public class PlanNamesController {

    private final PlanNamesService service;

    @Operation(summary = "List the names and links of my plan")
    @GetMapping
    public ResponseEntity<PlanNamesResponse> planNames() {
        return ResponseEntity.ok(service.names());
    }
}
