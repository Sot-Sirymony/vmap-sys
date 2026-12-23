package com.visionmapping.controller;

import com.visionmapping.dto.request.PlanBatchRequests;
import com.visionmapping.dto.response.PlanBatchResponses;
import com.visionmapping.service.batch.PlanBatchEvents;
import com.visionmapping.service.batch.PlanBatchService;
import com.visionmapping.web.ApiPaths;
import com.visionmapping.web.StreamingResponder;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/** V90 (FR-90-07 to FR-90-28): the signed-in person's batches of plan changes. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/assistant/batches", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Assistant batches", description = "Many plan changes, approved once and saved in the background")
public class PlanBatchController {

    private final PlanBatchService batches;
    private final PlanBatchEvents events;
    private final StreamingResponder streaming;

    @Operation(summary = "My batches of the last 30 days, without their rows")
    @GetMapping
    public ResponseEntity<List<PlanBatchResponses.PlanBatchView>> myBatches() {
        return ResponseEntity.ok(batches.list());
    }

    @Operation(summary = "One batch with its rows")
    @GetMapping("/{id}")
    public ResponseEntity<PlanBatchResponses.PlanBatchView> batch(@PathVariable @Size(max = 40) String id) {
        return ResponseEntity.ok(batches.watch(id));
    }

    @Operation(summary = "Follow a batch while it is being saved (server-sent events)")
    @GetMapping(value = "/{id}/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<StreamingResponseBody> batchEvents(@PathVariable @Size(max = 40) String id) {
        return streaming.events(events.of(id));
    }

    @Operation(summary = "Approve a planned batch, without the rows I unticked, and start it")
    @PostMapping(value = "/{id}/approve", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PlanBatchResponses.PlanBatchView> approveBatch(@PathVariable @Size(max = 40) String id,
            @Valid @RequestBody PlanBatchRequests.BatchApproval request) {
        return ResponseEntity.ok(batches.approve(id, java.util.Objects.requireNonNullElse(request.untick(), List.of()), request.language()));
    }

    @Operation(summary = "Choose Not now, or stop the items that have not started")
    @PostMapping("/{id}/cancel")
    public ResponseEntity<PlanBatchResponses.PlanBatchView> cancelBatch(@PathVariable @Size(max = 40) String id) {
        return ResponseEntity.ok(batches.cancel(id));
    }

    @Operation(summary = "Try the failed items again")
    @PostMapping("/{id}/retry")
    public ResponseEntity<PlanBatchResponses.PlanBatchView> retryBatch(@PathVariable @Size(max = 40) String id) {
        return ResponseEntity.ok(batches.retry(id));
    }

    @Operation(summary = "Undo every saved item of a batch")
    @PostMapping("/{id}/undo")
    public ResponseEntity<PlanBatchResponses.BatchUndone> undoBatch(@PathVariable @Size(max = 40) String id) {
        return ResponseEntity.ok(batches.undoAll(id));
    }
}
