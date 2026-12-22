package com.visionmapping.controller;

import com.visionmapping.dto.request.StreamlineRequests;
import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.service.StreamlineGroundService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V82 (BRD 82, WP1): the Boil it down stage of a Streamline review. Every call
 * answers with the whole review, scoped to the signed-in user. DELETE archives
 * an answer; restore brings it back.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/streamline-reviews/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Streamline reviews", description = "The five-stage Streamline review and its AI help")
public class StreamlineGroundController {

    private final StreamlineGroundService service;

    @Operation(summary = "Save the real goal and the usual cost")
    @PutMapping(value = "/ground", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> saveGround(@PathVariable @Positive Long id,
                                                                 @Valid @RequestBody StreamlineRequests.Ground request) {
        return ResponseEntity.ok(service.saveGround(id, request));
    }

    @Operation(summary = "Finish Boil it down")
    @PostMapping("/ground/complete")
    public ResponseEntity<StreamlineResponses.Review> complete(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(service.complete(id));
    }

    @Operation(summary = "Skip Boil it down, with a reason")
    @PostMapping(value = "/ground/not-needed", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> notNeeded(@PathVariable @Positive Long id,
                                                                @Valid @RequestBody StreamlineRequests.NotNeeded request) {
        return ResponseEntity.ok(service.notNeeded(id, request));
    }

    // ---------- Beliefs ----------

    @Operation(summary = "Add a belief")
    @PostMapping(value = "/beliefs", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> addBelief(@PathVariable @Positive Long id,
                                                                @Valid @RequestBody StreamlineRequests.Belief request) {
        return ResponseEntity.ok(service.addBelief(id, request));
    }

    @Operation(summary = "Change the order of the beliefs")
    @PutMapping(value = "/beliefs/order", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> orderBeliefs(@PathVariable @Positive Long id,
                                                                   @Valid @RequestBody StreamlineRequests.Order request) {
        return ResponseEntity.ok(service.orderBeliefs(id, request));
    }

    @Operation(summary = "Change a belief")
    @PutMapping(value = "/beliefs/{beliefId}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> updateBelief(@PathVariable @Positive Long id, @PathVariable @Positive Long beliefId,
                                                                   @Valid @RequestBody StreamlineRequests.Belief request) {
        return ResponseEntity.ok(service.updateBelief(id, beliefId, request));
    }

    @Operation(summary = "Remove a belief (archived, can be restored)")
    @DeleteMapping("/beliefs/{beliefId}")
    public ResponseEntity<StreamlineResponses.Review> archiveBelief(@PathVariable @Positive Long id, @PathVariable @Positive Long beliefId) {
        return ResponseEntity.ok(service.archiveBelief(id, beliefId));
    }

    @Operation(summary = "Bring back a removed belief")
    @PostMapping("/beliefs/{beliefId}/restore")
    public ResponseEntity<StreamlineResponses.Review> restoreBelief(@PathVariable @Positive Long id, @PathVariable @Positive Long beliefId) {
        return ResponseEntity.ok(service.restoreBelief(id, beliefId));
    }

    // ---------- Parts ----------

    @Operation(summary = "Add a part")
    @PostMapping(value = "/parts", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> addPart(@PathVariable @Positive Long id,
                                                              @Valid @RequestBody StreamlineRequests.Part request) {
        return ResponseEntity.ok(service.addPart(id, request));
    }

    @Operation(summary = "Change a part")
    @PutMapping(value = "/parts/{partId}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> updatePart(@PathVariable @Positive Long id, @PathVariable @Positive Long partId,
                                                                 @Valid @RequestBody StreamlineRequests.Part request) {
        return ResponseEntity.ok(service.updatePart(id, partId, request));
    }

    @Operation(summary = "Remove a part (archived, can be restored)")
    @DeleteMapping("/parts/{partId}")
    public ResponseEntity<StreamlineResponses.Review> archivePart(@PathVariable @Positive Long id, @PathVariable @Positive Long partId) {
        return ResponseEntity.ok(service.archivePart(id, partId));
    }

    @Operation(summary = "Bring back a removed part")
    @PostMapping("/parts/{partId}/restore")
    public ResponseEntity<StreamlineResponses.Review> restorePart(@PathVariable @Positive Long id, @PathVariable @Positive Long partId) {
        return ResponseEntity.ok(service.restorePart(id, partId));
    }

    // ---------- New answers ----------

    @Operation(summary = "Add a new answer")
    @PostMapping(value = "/options", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> addOption(@PathVariable @Positive Long id,
                                                                @Valid @RequestBody StreamlineRequests.Option request) {
        return ResponseEntity.ok(service.addOption(id, request));
    }

    @Operation(summary = "Change a new answer")
    @PutMapping(value = "/options/{optionId}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> updateOption(@PathVariable @Positive Long id, @PathVariable @Positive Long optionId,
                                                                   @Valid @RequestBody StreamlineRequests.Option request) {
        return ResponseEntity.ok(service.updateOption(id, optionId, request));
    }

    @Operation(summary = "Remove a new answer (archived, can be restored)")
    @DeleteMapping("/options/{optionId}")
    public ResponseEntity<StreamlineResponses.Review> archiveOption(@PathVariable @Positive Long id, @PathVariable @Positive Long optionId) {
        return ResponseEntity.ok(service.archiveOption(id, optionId));
    }

    @Operation(summary = "Bring back a removed new answer")
    @PostMapping("/options/{optionId}/restore")
    public ResponseEntity<StreamlineResponses.Review> restoreOption(@PathVariable @Positive Long id, @PathVariable @Positive Long optionId) {
        return ResponseEntity.ok(service.restoreOption(id, optionId));
    }

    @Operation(summary = "Test a new answer small: add it to the plan as a trial")
    @PostMapping(value = "/options/{optionId}/test", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StreamlineResponses.Review> testOption(@PathVariable @Positive Long id, @PathVariable @Positive Long optionId,
                                                                 @Valid @RequestBody StreamlineRequests.OptionTest request) {
        return ResponseEntity.ok(service.testOption(id, optionId, request));
    }
}
