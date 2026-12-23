package com.visionmapping.controller;

import com.visionmapping.dto.request.EmailFirstAnswerRequest;
import com.visionmapping.dto.response.SignInAnswer;
import com.visionmapping.service.emailsignin.EmailFirstQuestionService;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.util.ClientIp;
import com.visionmapping.web.ApiPaths;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * V93 (BRD V93.0.0): email sign-in. Public, because nobody is signed in yet;
 * the link, the code with the asking browser's key, or the question token is
 * the key. Answers are never stored by the browser.
 */
@RestController
@RequestMapping(value = ApiPaths.V1 + "/auth/email", produces = MediaType.APPLICATION_JSON_VALUE)
@Validated
@RequiredArgsConstructor
@Tag(name = "Email sign-in", description = "Sign in with a link or code sent by email")
public class EmailSignInController {

    private final EmailFirstQuestionService firstQuestion;
    private final RequestRateLimiter rateLimiter;

    /** FR-93-35 to FR-93-37: the owner's answer about the password, then the session or the second step. */
    @Operation(summary = "Answer the first email sign-in question")
    @PostMapping(value = "/first-answer", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SignInAnswer> firstAnswer(@Valid @RequestBody EmailFirstAnswerRequest request, HttpServletRequest http) {
        rateLimiter.check(RequestRateLimiter.Action.TWO_FACTOR_VERIFY, ClientIp.of(http));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(firstQuestion.answer(request));
    }
}
