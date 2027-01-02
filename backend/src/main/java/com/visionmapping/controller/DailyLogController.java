package com.visionmapping.controller;

import com.visionmapping.dto.request.GrowthRequests.DailyEntryRequest;
import com.visionmapping.dto.request.GrowthRequests.FocusScoreRequest;
import com.visionmapping.dto.request.GrowthRequests.TimeZoneRequest;
import com.visionmapping.dto.response.GrowthResponses.DailyLogResponse;
import com.visionmapping.dto.response.GrowthResponses.TopThreeResponse;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.support.KhmerProverbsText;
import com.visionmapping.service.TopThreeService;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** V66 (GS-FR-08 to GS-FR-17): the Daily Log and today's top 3 with their scores. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/daily-log", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Daily Log", description = "Proverbs by date, verse of the day, plan, reflection and today's top 3")
public class DailyLogController {

    private final DailyLogService dailyLogService;
    private final TopThreeService topThreeService;
    private final KhmerProverbsText khmerProverbs;

    @Operation(summary = "One Daily Log day; today in the user's time zone when no date is given")
    @GetMapping
    public ResponseEntity<DailyLogResponse> day(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            // V137: a page that does not show the chapter asks without the Khmer text, so it downloads less.
            @RequestParam(defaultValue = "true") boolean khmer) {
        DailyLogResponse day = dailyLogService.day(date);
        return ResponseEntity.ok(khmer ? khmerProverbs.addTo(day) : day);
    }

    @Operation(summary = "Save what changed on one Daily Log day")
    @PutMapping(value = "/{date}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DailyLogResponse> save(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody DailyEntryRequest request) {
        return ResponseEntity.ok(khmerProverbs.addTo(dailyLogService.save(date, request)));
    }

    @Operation(summary = "Save the browser's time zone when the user has none yet (BR-01)")
    @PutMapping(value = "/time-zone", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DailyLogResponse> saveTimeZone(@Valid @RequestBody TimeZoneRequest request) {
        return ResponseEntity.ok(khmerProverbs.addTo(dailyLogService.saveTimeZone(request.timeZone())));
    }

    @Operation(summary = "Today's Next dream step, the same on Today and in the Daily Log (V69)")
    @GetMapping("/next-dream-step")
    public ResponseEntity<com.visionmapping.dto.response.GrowthResponses.NextDreamStepResponse> nextDreamStep() {
        return ResponseEntity.ok(dailyLogService.nextDreamStep());
    }

    @Operation(summary = "Today's top 3 with their scores, and this week's task diligence %")
    @GetMapping("/top-three")
    public ResponseEntity<TopThreeResponse> topThree(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(topThreeService.day(date));
    }

    @Operation(summary = "Score one of a day's top 3")
    @PutMapping(value = "/top-three/{date}/score", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TopThreeResponse> score(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @Valid @RequestBody FocusScoreRequest request) {
        return ResponseEntity.ok(topThreeService.score(date, request));
    }
}
