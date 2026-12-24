package com.visionmapping.controller;

import com.visionmapping.dto.request.EmailFirstAnswerRequest;
import com.visionmapping.dto.request.EmailSignInCodeRequest;
import com.visionmapping.dto.request.EmailSignInLinkRequest;
import com.visionmapping.dto.request.EmailSignInStartRequest;
import com.visionmapping.dto.response.EmailSignInLinkCheckResponse;
import com.visionmapping.dto.response.EmailSignInStartResponse;
import com.visionmapping.dto.response.SignInAnswer;
import com.visionmapping.service.emailsignin.EmailFirstQuestionService;
import com.visionmapping.service.emailsignin.EmailSignInLimiter;
import com.visionmapping.service.emailsignin.EmailSignInService;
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
    private final EmailSignInService emailSignIn;
    private final EmailSignInLimiter limiter;

    /** FR-93-21: the same answer for every address; the email goes out in the background. */
    @Operation(summary = "Email me a sign-in link")
    @PostMapping(value = "/request", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<EmailSignInStartResponse> request(@Valid @RequestBody EmailSignInStartRequest request, HttpServletRequest http) {
        return ResponseEntity.accepted().cacheControl(CacheControl.noStore())
                .body(emailSignIn.start(request, ClientIp.of(http), http.getHeader("User-Agent")));
    }

    /** FR-93-22, FR-93-27: the code, typed in the browser that asked. */
    @Operation(summary = "Sign in with the emailed code")
    @PostMapping(value = "/code", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SignInAnswer> code(@Valid @RequestBody EmailSignInCodeRequest request, HttpServletRequest http) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(emailSignIn.code(request, ClientIp.of(http), http.getHeader("User-Agent")));
    }

    /** FR-93-25: what the link page shows; looking uses nothing. */
    @Operation(summary = "Look at a sign-in link without using it")
    @PostMapping(value = "/link/check", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<EmailSignInLinkCheckResponse> checkLink(@Valid @RequestBody EmailSignInLinkRequest request,
                                                                  HttpServletRequest http) {
        limiter.codeCheck(ClientIp.of(http));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(emailSignIn.checkLink(request.link(), request.browserId()));
    }

    /** FR-93-26: Sign in, pressed on the link page. */
    @Operation(summary = "Sign in with the emailed link")
    @PostMapping(value = "/link", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SignInAnswer> link(@Valid @RequestBody EmailSignInLinkRequest request, HttpServletRequest http) {
        limiter.codeCheck(ClientIp.of(http));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(emailSignIn.useLink(request, http.getHeader("User-Agent")));
    }

    /** FR-93-35 to FR-93-37: the owner's answer about the password, then the session or the second step. */
    @Operation(summary = "Answer the first email sign-in question")
    @PostMapping(value = "/first-answer", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SignInAnswer> firstAnswer(@Valid @RequestBody EmailFirstAnswerRequest request, HttpServletRequest http) {
        limiter.codeCheck(ClientIp.of(http));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(firstQuestion.answer(request));
    }
}
