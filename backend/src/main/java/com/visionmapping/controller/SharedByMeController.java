package com.visionmapping.controller;

import com.visionmapping.dto.response.SharedItemResponse;
import com.visionmapping.service.SharedByMeService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V108 (FR-108-16): the page Shared by me. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/shared-by-me", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Shared by me", description = "Every plan and report the signed-in person shares")
public class SharedByMeController {

    private final SharedByMeService service;

    @Operation(summary = "List everything I share")
    @GetMapping
    public ResponseEntity<List<SharedItemResponse>> list() {
        return ResponseEntity.ok(service.list());
    }
}
