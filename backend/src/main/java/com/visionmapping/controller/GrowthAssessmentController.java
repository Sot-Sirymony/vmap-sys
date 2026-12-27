package com.visionmapping.controller;

import com.visionmapping.dto.request.GrowthRequests.ChainFullCheckRequest;
import com.visionmapping.dto.request.GrowthRequests.ChainPlanRequest;
import com.visionmapping.dto.request.GrowthRequests.ProfileAssessmentRequest;
import com.visionmapping.dto.response.GrowthResponses.ChainFullCheckResponse;
import com.visionmapping.dto.response.GrowthResponses.ChainPlanResponse;
import com.visionmapping.dto.response.GrowthResponses.ProfileAssessmentResponse;
import com.visionmapping.dto.response.GrowthResponses.WhereIAmResponse;
import com.visionmapping.service.GrowthAssessmentService;
import com.visionmapping.service.WhereIAmService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V66 (GS-FR-18, GS-FR-24, GS-FR-25): profile assessment, full chain check and chain plans. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/growth", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Growth assessments", description = "Profile assessment, full chain check and chain plans")
public class GrowthAssessmentController {

    private final GrowthAssessmentService service;
    private final WhereIAmService whereIAm;

    @Operation(summary = "Where the user is on the path: next lesson, week action, open entries, a check to retake (V107)")
    @GetMapping("/where-i-am")
    public ResponseEntity<WhereIAmResponse> whereIAm(@RequestParam(defaultValue = "en") String language) {
        return ResponseEntity.ok(whereIAm.mine(language));
    }

    @Operation(summary = "Profile assessment history and when the next take opens")
    @GetMapping("/profile-assessments")
    public ResponseEntity<ProfileAssessmentResponse> profile() {
        return ResponseEntity.ok(service.profile());
    }

    @Operation(summary = "Take the profile assessment (every 90 days)")
    @PostMapping(value = "/profile-assessments", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ProfileAssessmentResponse> takeProfile(@Valid @RequestBody ProfileAssessmentRequest request) {
        return ResponseEntity.ok(service.takeProfile(request));
    }

    @Operation(summary = "Full chain check history and when the next take opens")
    @GetMapping("/chain-full-checks")
    public ResponseEntity<ChainFullCheckResponse> fullCheck() {
        return ResponseEntity.ok(service.fullCheck());
    }

    @Operation(summary = "Take the full chain check (every 30 days)")
    @PostMapping(value = "/chain-full-checks", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ChainFullCheckResponse> takeFullCheck(@Valid @RequestBody ChainFullCheckRequest request) {
        return ResponseEntity.ok(service.takeFullCheck(request));
    }

    @Operation(summary = "The six chain plans, focus chain first")
    @GetMapping("/chain-plans")
    public ResponseEntity<List<ChainPlanResponse>> plans() {
        return ResponseEntity.ok(service.plans());
    }

    @Operation(summary = "Save one chain's plan")
    @PutMapping(value = "/chain-plans/{chainKey}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<ChainPlanResponse>> savePlan(@PathVariable String chainKey, @Valid @RequestBody ChainPlanRequest request) {
        return ResponseEntity.ok(service.savePlan(chainKey, request));
    }

    @Operation(summary = "Tick or untick one week's chain action (V69)")
    @PutMapping(value = "/chain-week-actions/{id}/done", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<ChainPlanResponse>> setWeekActionDone(@PathVariable @jakarta.validation.constraints.Positive Long id,
            @Valid @RequestBody com.visionmapping.dto.request.GrowthRequests.WeekActionDoneRequest request) {
        return ResponseEntity.ok(service.setWeekActionDone(id, request.done()));
    }
}
