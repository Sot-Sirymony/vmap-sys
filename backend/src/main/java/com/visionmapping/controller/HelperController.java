package com.visionmapping.controller;

import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.response.HelperResponse;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.SavedKind;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.ApiResponses;
import com.visionmapping.web.SavedOnce;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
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

/** V38 (BRD 38): obstacle helpers, the people and resources that can remove an obstacle. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/helpers", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Helpers", description = "People and resources that help remove obstacles")
public class HelperController {

    private final com.visionmapping.service.StoryService storyService;

    @Operation(summary = "Read the story of one of your helpers: obstacles, helpers, partners, messages, contacts and actions (V48)")
    @GetMapping("/{id}/story")
    public ResponseEntity<com.visionmapping.dto.response.StoryResponse> story(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(storyService.story("helper", id));
    }

    private final HelperService service;

    @Operation(summary = "List helpers, one page at a time")
    @GetMapping
    public ResponseEntity<PagedResponse<HelperResponse>> list(
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
            @RequestParam(defaultValue = "false") boolean includeArchived,
            @RequestParam(required = false) ObstacleType category,
            @RequestParam(required = false) @Positive Long obstacleId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean resourcesOnly) {
        return ResponseEntity.ok(service.pageHelpers(pageable, ArchiveFilter.of(includeArchived), category, obstacleId, search,
                resourcesOnly));
    }

    @Operation(summary = "Count helpers in each category, optionally resources only")
    @GetMapping("/summary")
    public ResponseEntity<Map<ObstacleType, Long>> summary(
            @RequestParam(defaultValue = "false") boolean includeArchived,
            @RequestParam(defaultValue = "false") boolean resourcesOnly) {
        return ResponseEntity.ok(service.summary(ArchiveFilter.of(includeArchived), resourcesOnly));
    }

    @Operation(summary = "Suggest a reference code for a helper, such as U01")
    @GetMapping("/reference-code-suggestion")
    public ResponseEntity<Map<String, String>> suggestReferenceCode(
            @RequestParam(required = false) String details,
            @RequestParam HelperKind kind) {
        return ResponseEntity.ok(Map.of("referenceCode", service.suggestReferenceCode(details, kind)));
    }

    @Operation(summary = "Create a helper")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @SavedOnce(SavedKind.HELPER)
    public ResponseEntity<HelperResponse> create(@Valid @RequestBody HelperRequest request) {
        HelperResponse created = service.createHelper(request);
        return ApiResponses.created(created.id(), created);
    }

    @Operation(summary = "Get a helper with the obstacles it is on")
    @GetMapping("/{id}")
    public ResponseEntity<HelperResponse> get(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.getHelper(id));
    }

    @Operation(summary = "Update a helper")
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<HelperResponse> update(@PathVariable @Positive Long id, @Valid @RequestBody HelperRequest request) {
        return ResponseEntity.ok(service.updateHelper(id, request));
    }

    @Operation(summary = "Archive a helper")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @Positive Long id) {
        service.archiveHelper(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Link a person or organization helper to a partner, or to a new partner made from it (V48)")
    @PostMapping(value = "/{id}/partner", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<HelperResponse> linkPartner(@PathVariable @Positive Long id,
                                                      @Valid @RequestBody(required = false) com.visionmapping.dto.request.LinkPartnerRequest request) {
        Long partnerId = request == null ? null : request.partnerId();
        return ResponseEntity.ok(service.linkPartner(id, partnerId));
    }

    @Operation(summary = "Restore an archived helper")
    @PostMapping("/{id}/restore")
    public ResponseEntity<Void> restore(@PathVariable @Positive Long id) {
        service.restoreHelper(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Delete an archived helper permanently")
    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<Void> deletePermanently(@PathVariable @Positive Long id) {
        service.permanentlyDeleteHelper(id);
        return ResponseEntity.noContent().build();
    }
}
