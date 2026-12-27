package com.visionmapping.controller;

import com.visionmapping.dto.request.SnoozeRequest;
import com.visionmapping.dto.response.FollowUpDueRow;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.service.FollowUpsDueService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V48 (FR-48-13): Follow-ups due, and snoozing one of them. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/follow-ups-due", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Follow-ups due", description = "Messages, helpers and partners waiting on a follow-up")
public class FollowUpsDueController {

    private final FollowUpsDueService service;

    @io.swagger.v3.oas.annotations.Operation(summary = "List every request that waits for an answer")
    @org.springframework.web.bind.annotation.GetMapping("/waiting")
    public org.springframework.http.ResponseEntity<java.util.List<com.visionmapping.dto.response.FollowUpDueRow>> waiting() {
        return org.springframework.http.ResponseEntity.ok(service.waiting());
    }

    @Operation(summary = "List what is due a follow-up, the longest waiting first")
    @GetMapping
    public ResponseEntity<List<FollowUpDueRow>> due() {
        return ResponseEntity.ok(service.due());
    }

    @Operation(summary = "Snooze one row until a later date")
    @PostMapping(value = "/snoozes", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> snooze(@Valid @RequestBody SnoozeRequest request) {
        service.snooze(request);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Undo a snooze")
    @DeleteMapping("/snoozes")
    public ResponseEntity<Void> wake(@RequestParam SnoozeRecordType type, @RequestParam @Positive Long recordId) {
        service.wake(type, recordId);
        return ResponseEntity.noContent().build();
    }
}
