package com.visionmapping.controller;

import com.visionmapping.dto.request.DailyFocusRequest;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.DailyPlanResponse.ItemRef;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import com.visionmapping.service.DailyPlanService;
import com.visionmapping.service.reminder.ReminderQuiet;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;

@RestController
@RequestMapping(value = ApiPaths.V1 + "/daily-plan", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Daily plan", description = "The plan for one day")
public class DailyPlanController {

    private final com.visionmapping.service.CachedViews views;
    private final DailyPlanService service;
    private final ReminderQuiet visits;

    @Operation(summary = "Get the plan for a day")
    @GetMapping
    public ResponseEntity<DailyPlanResponse> get(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                                 @RequestParam(required = false) @jakarta.validation.constraints.Size(max = 60) String tz,
                                                 @RequestParam(defaultValue = "false") boolean compact,
                                                 @RequestParam(defaultValue = "false") boolean allDone) {
        // V87 (FR-87-25): opening Today counts as being here, so reminders do not rest.
        visits.seen();
        // V52 (FR-52-22): tz is the browser's time zone, so "Done today" is the user's own day.
        DailyPlanResponse plan = service.privatePartOf(views.dailyPlan(date, tz));
        return ResponseEntity.ok(compact ? plan.compact(allDone) : plan);
    }

    @Operation(summary = "Save the day's Focus (V55, up to three items)")
    @PutMapping(value = "/{date}/focus", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> saveFocus(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                          @Valid @RequestBody DailyFocusRequest request) {
        service.saveFocus(date, request.items().stream()
                .map(ref -> new ItemRef(Kind.valueOf(ref.kind()), ref.id(), null)).toList());
        return ResponseEntity.noContent().build();
    }
}
