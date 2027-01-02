package com.visionmapping.controller;

import com.visionmapping.dto.response.PageStartResponse;
import com.visionmapping.service.PageStartService;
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

/**
 * One call in place of seven when VMS opens. It is not on the lists of what a person may still ask while two-step
 * sign-in or the behaviour check holds them back: they get 403 here, and the page asks the single endpoints.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/page-start", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Page start", description = "What every page needs when the app opens, in one answer")
public class PageStartController {

    private final PageStartService service;

    @Operation(summary = "Appearance, sidebar, counts, growth settings, AI, two-step and behaviour check status in one answer")
    @GetMapping
    public ResponseEntity<PageStartResponse> pageStart() {
        return ResponseEntity.ok(service.pageStart());
    }
}
