package com.visionmapping.controller;

import com.visionmapping.dto.request.BibleKeyRequest;
import com.visionmapping.dto.request.BibleSettingsRequest;
import com.visionmapping.dto.response.BibleSettingsResponse;
import com.visionmapping.security.Authorities;
import com.visionmapping.web.RequiresStepUp;
import com.visionmapping.service.BibleSettingsService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V140 (BRD 140, section 6.1): the admin's YouVersion connection. The service checks the role. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/admin/bible-settings", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('" + Authorities.MANAGE_AI_SETTINGS + "')")
@Tag(name = "Admin: Bible settings", description = "The YouVersion app key and the Khmer version")
public class BibleSettingsController {

    private final BibleSettingsService service;

    @Operation(summary = "Get the Bible settings")
    @GetMapping
    public ResponseEntity<BibleSettingsResponse> getBibleSettings() {
        return ResponseEntity.ok(service.get());
    }

    @Operation(summary = "Change the Khmer version")
    @PutMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<BibleSettingsResponse> updateBibleSettings(@Valid @RequestBody BibleSettingsRequest request) {
        return ResponseEntity.ok(service.update(request));
    }

    @Operation(summary = "Save the YouVersion app key")
    @PutMapping(value = "/app-key", consumes = MediaType.APPLICATION_JSON_VALUE)
    @RequiresStepUp
    public ResponseEntity<BibleSettingsResponse> saveBibleAppKey(@Valid @RequestBody BibleKeyRequest request) {
        return ResponseEntity.ok(service.saveKey(request));
    }

    @Operation(summary = "Remove the YouVersion app key")
    @DeleteMapping("/app-key")
    @RequiresStepUp
    public ResponseEntity<BibleSettingsResponse> removeBibleAppKey() {
        return ResponseEntity.ok(service.removeKey());
    }

    @Operation(summary = "Test the YouVersion connection")
    @PostMapping("/test")
    public ResponseEntity<BibleSettingsResponse> testBibleConnection() {
        return ResponseEntity.ok(service.test());
    }
}
