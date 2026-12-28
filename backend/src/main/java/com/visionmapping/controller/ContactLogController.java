package com.visionmapping.controller;

import com.visionmapping.dto.request.ContactLogRequest;
import com.visionmapping.dto.response.ContactLogResponse;
import com.visionmapping.service.ContactLogService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V44 (FR-20 to FR-23): the contact log with a partner. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/contact-logs", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Contact logs", description = "Calls, messages, meetings and emails with a partner, and what was agreed")
public class ContactLogController {

    private final ContactLogService service;

    @Operation(summary = "List one partner's contacts, newest first")
    @GetMapping
    public ResponseEntity<List<ContactLogResponse>> list(@RequestParam @Positive Long partnerId) {
        return ResponseEntity.ok(service.forPartner(partnerId));
    }

    @Operation(summary = "Log a contact; ticked agreed points become tasks")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ContactLogResponse> create(@Valid @RequestBody ContactLogRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @Operation(summary = "Archive a contact")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> archive(@PathVariable @Positive Long id) {
        service.archive(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Restore an archived contact")
    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restore(@PathVariable @Positive Long id) {
        service.restore(id);
        return ResponseEntity.noContent().build();
    }
}
