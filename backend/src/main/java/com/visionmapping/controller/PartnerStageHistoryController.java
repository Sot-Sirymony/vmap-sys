package com.visionmapping.controller;

import com.visionmapping.dto.response.WeekPlanResponses.StageHistoryResponse;
import com.visionmapping.service.PartnerStageHistoryService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V68 (GM-FR-07, D-68-3): a partner's stage history. */
@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping(value = ApiPaths.V1 + "/partners", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Partner stage history", description = "When a partner moved from one stage to another")
public class PartnerStageHistoryController {

    private final PartnerStageHistoryService stageHistoryService;

    @Operation(summary = "A partner's stage changes, newest first")
    @GetMapping("/{id}/stage-history")
    public ResponseEntity<StageHistoryResponse> stageHistory(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(stageHistoryService.history(id));
    }
}
