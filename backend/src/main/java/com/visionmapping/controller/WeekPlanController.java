package com.visionmapping.controller;

import com.visionmapping.dto.request.GrowthRequests.PlannedWeekRequest;
import com.visionmapping.dto.response.WeekPlanResponses.WeekPlanResponse;
import com.visionmapping.service.TaskWeekPlanService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V68 (GM-FR-02, GM-FR-03): This week's plan and planning tasks into a week. */
@RestController
@Validated
@RequiredArgsConstructor
@RequestMapping(value = ApiPaths.V1 + "/tasks", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Week plan", description = "Tasks planned into a week")
public class WeekPlanController {

    private final TaskWeekPlanService weekPlanService;

    @Operation(summary = "This week's plan: the tasks planned for a week and its Tasks done %")
    @GetMapping("/week-plan")
    public ResponseEntity<WeekPlanResponse> weekPlan(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return ResponseEntity.ok(weekPlanService.weekPlan(weekStart));
    }

    @Operation(summary = "Plan tasks for a week, or clear their planned week")
    @PatchMapping(value = "/planned-week", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> plan(@Valid @RequestBody PlannedWeekRequest request) {
        weekPlanService.plan(request);
        return ResponseEntity.noContent().build();
    }
}
