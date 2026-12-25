package com.visionmapping.controller;

import com.visionmapping.dto.response.SearchResultResponse;
import com.visionmapping.service.SearchService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V98 (BRD 98, D-98-4): the records behind the Search window (Ctrl K). The text typed is never logged (NFR-98-03). */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/search", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Search", description = "Find the user's own records by title, name or code")
public class SearchController {

    private final SearchService searchService;

    @Operation(summary = "Find active records by a part of their title, name or code: at most 5 of each kind")
    @GetMapping
    public ResponseEntity<List<SearchResultResponse>> search(@RequestParam("q") @Size(max = 200) String query,
            @RequestParam(defaultValue = "false") boolean includeHidden) {
        return ResponseEntity.ok(searchService.search(query, includeHidden));
    }
}
