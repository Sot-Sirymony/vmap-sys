package com.visionmapping.controller;

import com.visionmapping.dto.request.FollowUpDraftRequest;
import com.visionmapping.dto.request.MessageSentRequest;
import com.visionmapping.dto.request.SentUndoRequest;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.MessageSentResponse;
import com.visionmapping.dto.response.StoryResponse;
import com.visionmapping.service.MessageSendService;
import com.visionmapping.service.StoryService;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** V48: a message's story, "I sent it" with Undo, and Write follow-up. */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/communication-messages", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Communication messages", description = "Messages to partners")
public class MessageSendController {

    private final MessageSendService sendService;
    private final StoryService storyService;

    @Operation(summary = "Read the story of one of your messages (V48)")
    @GetMapping("/{id}/story")
    public ResponseEntity<StoryResponse> story(@PathVariable @Positive Long id) {
        return ResponseEntity.ok(storyService.story("message", id));
    }

    @Operation(summary = "I sent it: mark a draft Sent, set its follow-up date and move its helper and partner on (V48)")
    @PostMapping(value = "/{id}/sent", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<MessageSentResponse> markSent(@PathVariable @Positive Long id,
                                                        @Valid @RequestBody(required = false) MessageSentRequest request) {
        return ResponseEntity.ok(sendService.markSent(id, request));
    }

    @Operation(summary = "Undo I sent it (V48)")
    @PostMapping(value = "/{id}/sent/undo", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CommunicationMessageResponse> undoSent(@PathVariable @Positive Long id,
                                                                 @Valid @RequestBody SentUndoRequest undo) {
        return ResponseEntity.ok(sendService.undoSent(id, undo));
    }

    @Operation(summary = "Write a follow-up: a new draft linked to this message (V48)")
    @PostMapping(value = "/{id}/follow-up-draft", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CommunicationMessageResponse> followUpDraft(@PathVariable @Positive Long id,
                                                                      @Valid @RequestBody(required = false) FollowUpDraftRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sendService.followUpDraft(id, request));
    }
}
