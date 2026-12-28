package com.visionmapping.controller;

import com.visionmapping.dto.request.SaveTimeZoneRequest;
import com.visionmapping.dto.response.TimeZoneResponse;
import com.visionmapping.service.TimeZoneService;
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

/** V111 (FR-111-01): the one time zone that decides which day it is for the signed-in person. */
@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping(value = ApiPaths.V1 + "/account/time-zone", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Account", description = "My account: data export, deletion, reminders and sign-in methods")
public class TimeZoneController {

    private final TimeZoneService timeZoneService;

    @Operation(summary = "Get my time zone")
    @GetMapping
    public ResponseEntity<TimeZoneResponse> timeZone() {
        return ResponseEntity.ok(timeZoneService.current());
    }

    @Operation(summary = "Change my time zone", description = "My days and my reminders follow it. No date in the plan changes.")
    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TimeZoneResponse> saveTimeZone(@Valid @RequestBody SaveTimeZoneRequest request) {
        return ResponseEntity.ok(timeZoneService.save(request));
    }
}
