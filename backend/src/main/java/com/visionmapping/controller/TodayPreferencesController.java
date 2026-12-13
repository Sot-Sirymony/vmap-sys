package com.visionmapping.controller;

import com.visionmapping.dto.request.TodayPreferencesRequest;
import com.visionmapping.dto.response.TodayPreferencesResponse;
import com.visionmapping.service.TodayPreferencesService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(value = ApiPaths.V1 + "/today-preferences", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Today preferences", description = "Customise Today")
public class TodayPreferencesController {

    private final TodayPreferencesService service;

    @Operation(summary = "Get the Today blocks hidden and whether / opens Today (V55)")
    @GetMapping
    public ResponseEntity<TodayPreferencesResponse> get() {
        return ResponseEntity.ok(service.get());
    }

    @Operation(summary = "Save Customise Today (V55)")
    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TodayPreferencesResponse> save(@Valid @RequestBody TodayPreferencesRequest request) {
        return ResponseEntity.ok(service.save(request));
    }
}
