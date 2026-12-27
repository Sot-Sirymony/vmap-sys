package com.visionmapping.controller;

import com.visionmapping.dto.request.GrowthRequests.CharacterRequest;
import com.visionmapping.dto.request.GrowthRequests.CriticismRequest;
import com.visionmapping.dto.request.GrowthRequests.GoalGapRequest;
import com.visionmapping.dto.request.GrowthRequests.PassionCheckRequest;
import com.visionmapping.dto.request.GrowthRequests.RelationshipRequest;
import com.visionmapping.dto.request.GrowthRequests.SetbackRequest;
import com.visionmapping.dto.response.GrowthResponses.CharacterResponse;
import com.visionmapping.dto.response.GrowthResponses.CriticismResponse;
import com.visionmapping.dto.response.GrowthResponses.GoalGapResponse;
import com.visionmapping.dto.response.GrowthResponses.PassionCheckResponse;
import com.visionmapping.dto.response.GrowthResponses.RelationshipResponse;
import com.visionmapping.dto.response.GrowthResponses.SetbackResponse;
import com.visionmapping.service.GrowthLogService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.ApiResponses;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * V66 (GS-FR-20, GS-FR-23, GS-FR-26 to GS-FR-29): gaps per goal, setbacks, the
 * criticism, character and relationship logs, and the weekly passion check.
 * Private to their owner (GS-NFR-03).
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/growth", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Growth logs", description = "Gaps per goal, setbacks, criticism, character, relationships and passion")
public class GrowthLogController {

    private final GrowthLogService service;
    private final com.visionmapping.service.EntryPrivacyService privacy;

    @Operation(summary = "List the user's gap on a goals")
    @GetMapping("/goal-gaps")
    public ResponseEntity<List<GoalGapResponse>> listGap(@RequestParam(required = false) @Positive Long goalId) {
        return ResponseEntity.ok(service.gaps(goalId));
    }

    @Operation(summary = "Add a gap on a goal")
    @PostMapping(value = "/goal-gaps", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<GoalGapResponse> createGap(@Valid @RequestBody GoalGapRequest request) {
        GoalGapResponse created = service.createGap(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Change a gap on a goal")
    @PutMapping(value = "/goal-gaps/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<GoalGapResponse> updateGap(@PathVariable @Positive Long id, @Valid @RequestBody GoalGapRequest request) {
        return ResponseEntity.ok(service.updateGap(id, request));
    }

    @Operation(summary = "Close or reopen a gap on a goal (V68 GM-FR-05)")
    @PutMapping(value = "/goal-gaps/{id}/closed", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<GoalGapResponse> closeGap(@PathVariable @Positive Long id,
            @Valid @RequestBody com.visionmapping.dto.request.GrowthRequests.GapClosedRequest request) {
        return ResponseEntity.ok(service.setGapClosed(id, request.closed()));
    }

    @Operation(summary = "Archive a gap on a goal")
    @DeleteMapping("/goal-gaps/{id}")
    public ResponseEntity<Void> archiveGap(@PathVariable @Positive Long id) {
        service.archiveGap(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "List the user's setback or attempts")
    @GetMapping("/setbacks")
    public ResponseEntity<List<SetbackResponse>> listSetback(@RequestParam(defaultValue = "false") boolean includeArchived) {
        return ResponseEntity.ok(service.setbacks(ArchiveFilter.of(includeArchived)));
    }

    @Operation(summary = "Add a setback or attempt")
    @PostMapping(value = "/setbacks", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SetbackResponse> createSetback(@Valid @RequestBody SetbackRequest request) {
        SetbackResponse created = service.createSetback(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Change a setback or attempt")
    @PutMapping(value = "/setbacks/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SetbackResponse> updateSetback(@PathVariable @Positive Long id, @Valid @RequestBody SetbackRequest request) {
        return ResponseEntity.ok(service.updateSetback(id, request));
    }

    @Operation(summary = "Archive a setback or attempt")
    @DeleteMapping("/setbacks/{id}")
    public ResponseEntity<Void> archiveSetback(@PathVariable @Positive Long id) {
        service.archiveSetback(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Restore an archived setback or attempt (V107)")
    @PostMapping("/setbacks/{id}/restore")
    public ResponseEntity<Void> restoreSetback(@PathVariable @Positive Long id) {
        service.restoreSetback(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "List the user's criticism entrys")
    @GetMapping("/criticism-entries")
    public ResponseEntity<List<CriticismResponse>> listCriticism(@RequestParam(defaultValue = "false") boolean includeArchived) {
        return ResponseEntity.ok(service.criticism(ArchiveFilter.of(includeArchived)));
    }

    @Operation(summary = "Add a criticism entry")
    @PostMapping(value = "/criticism-entries", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CriticismResponse> createCriticism(@Valid @RequestBody CriticismRequest request) {
        CriticismResponse created = service.createCriticism(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Change a criticism entry")
    @PutMapping(value = "/criticism-entries/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CriticismResponse> updateCriticism(@PathVariable @Positive Long id, @Valid @RequestBody CriticismRequest request) {
        return ResponseEntity.ok(service.updateCriticism(id, request));
    }

    @Operation(summary = "I made this change: tick or untick a criticism entry's change (V69)")
    @PutMapping(value = "/criticism-entries/{id}/change-made", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CriticismResponse> setChangeMade(@PathVariable @Positive Long id,
            @Valid @RequestBody com.visionmapping.dto.request.GrowthRequests.ChangeMadeRequest request) {
        return ResponseEntity.ok(service.setChangeMade(id, request.made(), request.madeOn()));
    }

    @Operation(summary = "Archive a criticism entry")
    @DeleteMapping("/criticism-entries/{id}")
    public ResponseEntity<Void> archiveCriticism(@PathVariable @Positive Long id) {
        service.archiveCriticism(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Restore an archived criticism entry (V107)")
    @PostMapping("/criticism-entries/{id}/restore")
    public ResponseEntity<Void> restoreCriticism(@PathVariable @Positive Long id) {
        service.restoreCriticism(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "List the user's character entrys")
    @GetMapping("/character-entries")
    public ResponseEntity<List<CharacterResponse>> listCharacter(@RequestParam(defaultValue = "false") boolean includeArchived) {
        return ResponseEntity.ok(service.character(ArchiveFilter.of(includeArchived)));
    }

    @Operation(summary = "Add a character entry")
    @PostMapping(value = "/character-entries", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CharacterResponse> createCharacter(@Valid @RequestBody CharacterRequest request) {
        CharacterResponse created = service.createCharacter(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Change a character entry")
    @PutMapping(value = "/character-entries/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CharacterResponse> updateCharacter(@PathVariable @Positive Long id, @Valid @RequestBody CharacterRequest request) {
        return ResponseEntity.ok(service.updateCharacter(id, request));
    }

    @Operation(summary = "Archive a character entry")
    @DeleteMapping("/character-entries/{id}")
    public ResponseEntity<Void> archiveCharacter(@PathVariable @Positive Long id) {
        service.archiveCharacter(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Restore an archived character entry (V107)")
    @PostMapping("/character-entries/{id}/restore")
    public ResponseEntity<Void> restoreCharacter(@PathVariable @Positive Long id) {
        service.restoreCharacter(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "List the user's relationship entrys")
    @GetMapping("/relationship-entries")
    public ResponseEntity<List<RelationshipResponse>> listRelationship(@RequestParam(defaultValue = "false") boolean includeArchived) {
        return ResponseEntity.ok(service.relationships(ArchiveFilter.of(includeArchived)));
    }

    @Operation(summary = "Add a relationship entry")
    @PostMapping(value = "/relationship-entries", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<RelationshipResponse> createRelationship(@Valid @RequestBody RelationshipRequest request) {
        RelationshipResponse created = service.createRelationship(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Change a relationship entry")
    @PutMapping(value = "/relationship-entries/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<RelationshipResponse> updateRelationship(@PathVariable @Positive Long id, @Valid @RequestBody RelationshipRequest request) {
        return ResponseEntity.ok(service.updateRelationship(id, request));
    }

    @Operation(summary = "Archive a relationship entry")
    @DeleteMapping("/relationship-entries/{id}")
    public ResponseEntity<Void> archiveRelationship(@PathVariable @Positive Long id) {
        service.archiveRelationship(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Restore an archived relationship entry (V107)")
    @PostMapping("/relationship-entries/{id}/restore")
    public ResponseEntity<Void> restoreRelationship(@PathVariable @Positive Long id) {
        service.restoreRelationship(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "This week's passion check, the history, and whether to revisit why the dream matters")
    @GetMapping("/passion-checks")
    public ResponseEntity<PassionCheckResponse> passion() {
        return ResponseEntity.ok(service.passion());
    }

    @Operation(summary = "Save this week's passion check")
    @PutMapping(value = "/passion-checks", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PassionCheckResponse> savePassion(@Valid @RequestBody PassionCheckRequest request) {
        return ResponseEntity.ok(service.savePassion(request));
    }

    @Operation(summary = "Who can read the user's private entries now (V107)")
    @GetMapping("/privacy")
    public ResponseEntity<com.visionmapping.dto.response.GrowthResponses.PrivacyResponse> privacy() {
        return ResponseEntity.ok(privacy.mine());
    }
}
