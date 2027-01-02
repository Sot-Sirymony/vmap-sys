package com.visionmapping.controller;

import com.visionmapping.dto.request.GrowthRequests.VerseRequest;
import com.visionmapping.dto.request.GrowthRequests.VerseTranslationRequest;
import com.visionmapping.dto.response.GrowthResponses.ProverbLine;
import com.visionmapping.dto.response.GrowthResponses.VerseResponse;
import com.visionmapping.service.VerseService;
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

/** V66 (GS-FR-09, GS-FR-10): the verse of the day and the Verse Library. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/verses", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Verses", description = "Saved verses in the user's own words")
public class VerseController {

    private final VerseService service;

    @Operation(summary = "List saved verses, newest first; search and filter by life area")
    @GetMapping
    public ResponseEntity<List<VerseResponse>> list(@RequestParam(required = false) String q,
            @RequestParam(required = false) @Positive Long visionAreaId,
            @RequestParam(defaultValue = "false") boolean includeArchived) {
        return ResponseEntity.ok(service.list(q, visionAreaId, ArchiveFilter.of(includeArchived)));
    }

    @Operation(summary = "The verses of a chapter of Proverbs, to pick one (V136)")
    @GetMapping("/proverbs/{chapter}")
    public ResponseEntity<List<ProverbLine>> chapter(@PathVariable @Positive int chapter) {
        return ResponseEntity.ok(service.chapter(chapter));
    }

    @Operation(summary = "Save a verse; a second verse of the day goes to the library only")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VerseResponse> create(@Valid @RequestBody VerseRequest request) {
        VerseResponse created = service.create(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Change a saved verse")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VerseResponse> update(@PathVariable @Positive Long id, @Valid @RequestBody VerseRequest request) {
        return ResponseEntity.ok(service.update(id, request));
    }

    @Operation(summary = "Keep the Khmer translation of a saved verse (V136)")
    @PutMapping(value = "/{id}/translation", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<VerseResponse> keepTranslation(@PathVariable @Positive Long id,
            @Valid @RequestBody VerseTranslationRequest request) {
        return ResponseEntity.ok(service.keepTranslation(id, request));
    }

    @Operation(summary = "Remove the Khmer translation of a saved verse (V136)")
    @DeleteMapping("/{id}/translation")
    public ResponseEntity<VerseResponse> removeTranslation(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.removeTranslation(id));
    }

    @Operation(summary = "Archive a saved verse")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.archive(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Restore an archived verse (V107)")
    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restore(@PathVariable @Positive Long id) {
        service.restore(id);
        return ResponseEntity.noContent().build();
    }
}
