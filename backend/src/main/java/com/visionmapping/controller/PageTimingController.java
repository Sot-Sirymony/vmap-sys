package com.visionmapping.controller;

import com.visionmapping.web.ApiPaths;
import com.visionmapping.dto.request.PageTimingRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V130 (FR-130-04): page load times, written to the server log only. Nothing is saved and no person is named. */
@Slf4j
@Validated
@RestController
@RequestMapping(value = ApiPaths.V1 + "/page-timings", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Page speed", description = "How long my pages took to open")
public class PageTimingController {

    @Operation(summary = "Report how long a page took to open")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> reportPageTiming(@Valid @RequestBody PageTimingRequest request) {
        log.info("PAGE page={} content={}ms load={}ms", request.page(), request.contentMs(), request.loadMs());
        return ResponseEntity.noContent().build();
    }
}
