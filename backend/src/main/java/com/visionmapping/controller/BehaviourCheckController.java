package com.visionmapping.controller;

import com.visionmapping.dto.request.BehaviourBlockRequest;
import com.visionmapping.dto.response.BehaviourBlockResponse;
import com.visionmapping.dto.response.BehaviourStatusResponse;
import com.visionmapping.service.behaviour.BehaviourCheckService;
import com.visionmapping.service.behaviour.BehaviourConsentService;
import com.visionmapping.web.RequiresStepUp;
import jakarta.validation.Valid;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V92 (BRD V92.0.0, FR-92-14 to FR-92-19): a person's own behaviour check on
 * Settings, Security. Off until they agree; no reason is ever asked. Blocks
 * of summary numbers come here from the page (FR-92-22).
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/account/behaviour-check", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Behaviour check", description = "Your own behaviour check: agree, pause, start again or turn off and delete")
public class BehaviourCheckController {

    private final BehaviourConsentService behaviourConsentService;
    private final BehaviourCheckService behaviourCheckService;

    @Operation(summary = "Get your behaviour check, in words")
    @GetMapping
    public ResponseEntity<BehaviourStatusResponse> behaviourStatus() {
        return ResponseEntity.ok(behaviourConsentService.status());
    }

    @Operation(summary = "Agree and turn your behaviour check on")
    @PostMapping("/agree")
    public ResponseEntity<BehaviourStatusResponse> agreeToBehaviourCheck() {
        return ResponseEntity.ok(behaviourConsentService.agree());
    }

    @Operation(summary = "Pause your behaviour check for 7 days")
    @PostMapping("/pause")
    public ResponseEntity<BehaviourStatusResponse> pauseBehaviourCheck() {
        return ResponseEntity.ok(behaviourConsentService.pause());
    }

    @Operation(summary = "Delete what was learned and start learning again")
    @PostMapping("/restart")
    public ResponseEntity<BehaviourStatusResponse> restartBehaviourCheck() {
        return ResponseEntity.ok(behaviourConsentService.restart());
    }

    @Operation(summary = "Turn your behaviour check off and delete its data")
    @DeleteMapping
    public ResponseEntity<BehaviourStatusResponse> withdrawBehaviourCheck() {
        return ResponseEntity.ok(behaviourConsentService.withdraw());
    }

    /** FR-92-22: one block of summary numbers; the answer says only what to do next. */
    @Operation(summary = "Send one block of typing and mouse summary numbers")
    @PostMapping(value = "/blocks", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<BehaviourBlockResponse> sendBehaviourBlock(@Valid @RequestBody BehaviourBlockRequest request) {
        return ResponseEntity.ok(behaviourCheckService.receive(request));
    }

    /** FR-92-35: after "Verify it's you" with the BEHAVIOUR_CHECK code, the session goes on. */
    @Operation(summary = "Go on in this session after the behaviour check asked")
    @RequiresStepUp
    @PostMapping("/verify")
    public ResponseEntity<BehaviourStatusResponse> verifyBehaviourCheck() {
        return ResponseEntity.ok(behaviourCheckService.verify());
    }
}
