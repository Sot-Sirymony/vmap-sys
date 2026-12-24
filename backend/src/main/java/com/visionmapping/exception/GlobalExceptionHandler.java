package com.visionmapping.exception;

import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.transaction.CannotCreateTransactionException;
import lombok.RequiredArgsConstructor;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityEventService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Turns every exception into an RFC 9457 {@link ProblemDetail} (built by
 * {@link Problems}, V33 D-33-13) with the right HTTP status, in one place. Messages are short and safe to show: raw framework
 * messages, which can name internal classes or echo the request, are never
 * returned. Unexpected exceptions are logged and answered with a plain 500.
 */
@RestControllerAdvice
@RequiredArgsConstructor
public class GlobalExceptionHandler {

    private final SecurityEventService securityEvents;

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request
    ) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .orElse("Validation failed");
        List<Problems.FieldProblem> errors = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> new Problems.FieldProblem(error.getField(), error.getDefaultMessage()))
                .toList();
        return Problems.answer(Problems.invalid(message, request.getRequestURI(), errors));
    }

    /**
     * A query param that can't be converted to its target type — most often an
     * unknown enum constant in a filter, e.g. ?supportType=NOPE. That is bad
     * input, not a server fault, so it must not surface as a 500.
     */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ProblemDetail> handleTypeMismatch(
            MethodArgumentTypeMismatchException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Invalid value for '" + exception.getName() + "'.",
                request);
    }

    /**
     * A query or path parameter outside its declared limits, e.g. ?minutes=1
     * where at least 5 is allowed. Spring raises one of these two depending on
     * how the controller is validated; both are bad input, never a 500.
     */
    @ExceptionHandler({ConstraintViolationException.class, HandlerMethodValidationException.class})
    public ResponseEntity<ProblemDetail> handleParameterValidation(Exception exception, HttpServletRequest request) {
        return buildResponse(HttpStatus.BAD_REQUEST, "One of the values sent is not allowed.", request);
    }

    /** A path that exists but not for this method, e.g. POST where only PUT is mapped: 405, not a 500. */
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetail> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.METHOD_NOT_ALLOWED, "This action is not supported here.", request);
    }

    /** A required query parameter left out is the caller's mistake, like a wrong one above. */
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ProblemDetail> handleMissingParameter(
            MissingServletRequestParameterException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Missing required parameter '" + exception.getParameterName() + "'.",
                request);
    }

    /**
     * A request body Jackson can't read — most often an unknown enum constant in
     * a JSON field, e.g. {"themeAccent":"CHARTREUSE"}. This is the same class of
     * mistake as the query-param case above, and deserves the same 400 rather
     * than falling through to the catch-all as an "Unexpected server error".
     *
     * <p>BR-33 leans on this: an unrecognised appearance value must be refused
     * at the boundary rather than stored, and the caller has to be able to tell
     * "you sent something invalid" apart from "the server broke".
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> handleUnreadableBody(
            HttpMessageNotReadableException exception,
            HttpServletRequest request
    ) {
        // The raw Jackson message names internal classes and echoes the payload,
        // so it isn't safe or useful to return verbatim. A rule broken while
        // reading the body (an unknown status, BRD 13 EJ-FR-11) has its own
        // short message, which is safe to return.
        for (Throwable cause = exception.getCause(); cause != null; cause = cause.getCause()) {
            if (cause instanceof BusinessRuleException rule) {
                return buildResponse(HttpStatus.BAD_REQUEST, rule.getMessage(), request);
            }
        }
        return buildResponse(HttpStatus.BAD_REQUEST, "Malformed or invalid request body.", request);
    }

    /** V19 RMC-09: a change the record's state does not allow, such as editing a final report. */
    @ExceptionHandler(StateConflictException.class)
    public ResponseEntity<ProblemDetail> handleStateConflict(
            StateConflictException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.CONFLICT, exception.getMessage(), request);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleNotFound(
            ResourceNotFoundException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.NOT_FOUND, exception.getMessage(), request);
    }

    /** V46 (FR-46-03): the goal or step already has an open review; the answer names it so the page can continue it. */
    @ExceptionHandler(StreamlineOpenException.class)
    public ResponseEntity<ProblemDetail> handleStreamlineOpen(StreamlineOpenException exception, HttpServletRequest request) {
        ProblemDetail problem = Problems.of(HttpStatus.BAD_REQUEST, exception.getMessage(), request.getRequestURI(),
                StreamlineOpenException.CODE, null, null);
        problem.setProperty("openReviewId", exception.getOpenReviewId());
        return Problems.answer(problem);
    }

    @ExceptionHandler(BusinessRuleException.class)
    public ResponseEntity<ProblemDetail> handleBusinessRule(
            BusinessRuleException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.BAD_REQUEST, exception.getMessage(), request);
    }

    /**
     * A user reaching an admin-only action (e.g. triaging another user's issue
     * report). It's a legitimate request from an authenticated user who simply
     * lacks the role — 403, not a 500.
     */
    /**
     * A rate limit, not a rejection of what was sent — the same request may well
     * succeed later, which is what 429 tells the client and 400 would not.
     */
    /** V20: "Verify it's you" answers, with the code the page acts on. */
    @ExceptionHandler(StepUpException.class)
    public ResponseEntity<ProblemDetail> handleStepUp(StepUpException exception, HttpServletRequest request) {
        return Problems.answer(Problems.of(exception.getStatus(), exception.getMessage(),
                request.getRequestURI(), exception.getCode(), exception.getTriesLeft(), exception.getAction()));
    }

    /** V21: a two-factor answer the page acts on (wrong code, step ended). */
    @ExceptionHandler(TwoFactorException.class)
    public ResponseEntity<ProblemDetail> handleTwoFactor(TwoFactorException exception, HttpServletRequest request) {
        return Problems.answer(Problems.of(exception.getStatus(), exception.getMessage(),
                request.getRequestURI(), exception.getCode(), exception.getTriesLeft(), null));
    }

    /** V91: a biometric sign-in or device answer the page acts on. Never names a key, challenge or signature. */
    @ExceptionHandler(PasskeyException.class)
    public ResponseEntity<ProblemDetail> handlePasskey(PasskeyException exception, HttpServletRequest request) {
        return Problems.answer(Problems.of(exception.getStatus(), exception.getMessage(),
                request.getRequestURI(), exception.getCode(), null, null));
    }

    @ExceptionHandler(TooManyRequestsException.class)
    public ResponseEntity<ProblemDetail> handleTooManyRequests(
            TooManyRequestsException exception,
            HttpServletRequest request
    ) {
        securityEvents.record(SecurityEventType.RATE_LIMITED, SecurityOutcome.DENIED, null, null,
                request.getMethod() + " " + request.getRequestURI());
        ResponseEntity<ProblemDetail> response =
                buildResponse(HttpStatus.TOO_MANY_REQUESTS, exception.getMessage(), request);
        if (exception.getRetryAfterSeconds() == null) {
            return response;
        }
        return ResponseEntity.status(response.getStatusCode())
                .headers(response.getHeaders())
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(exception.getRetryAfterSeconds()))
                .body(response.getBody());
    }

    /**
     * V10 (SEC-02-07): an upload over spring.servlet.multipart.max-file-size.
     * Without this it fell through to the catch-all and looked like a server
     * fault; 413 tells the user the file itself is the problem.
     */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ProblemDetail> handleUploadTooLarge(
            MaxUploadSizeExceededException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.CONTENT_TOO_LARGE,
                "The file is too large. The largest file you can upload is 10 MB.", request);
    }

    /** AI-NFR-02: AI is off or unreachable; the rest of the app still works. */
    @ExceptionHandler(AiUnavailableException.class)
    public ResponseEntity<ProblemDetail> handleAiUnavailable(
            AiUnavailableException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage(), request);
    }

    /** V14 (GA-FR-02): Google sign-in is not set up; password sign-in still works. */
    @ExceptionHandler(GoogleSignInUnavailableException.class)
    public ResponseEntity<ProblemDetail> handleGoogleSignInUnavailable(
            GoogleSignInUnavailableException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage(), request);
    }

    /** V10 (SEC-07-03): the refresh token no longer opens a session. */
    @ExceptionHandler(SessionEndedException.class)
    public ResponseEntity<ProblemDetail> handleSessionEnded(
            SessionEndedException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.UNAUTHORIZED, exception.getMessage(), request);
    }

    /** V10 (SEC-07-04): another tab renewed the session first; retry with its token. */
    @ExceptionHandler(SessionSupersededException.class)
    public ResponseEntity<ProblemDetail> handleSessionSuperseded(
            SessionSupersededException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.CONFLICT, exception.getMessage(), request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> handleAccessDenied(
            AccessDeniedException exception,
            HttpServletRequest request
    ) {
        securityEvents.record(SecurityEventType.ACCESS_DENIED, SecurityOutcome.DENIED, null, null,
                request.getMethod() + " " + request.getRequestURI());
        // V33 (D-33-15): a refusal from @PreAuthorize carries Spring's own "Access Denied";
        // it gets the same words as a refusal from the security filter chain.
        String message = exception instanceof AuthorizationDeniedException
                ? "You do not have permission to perform this action." : exception.getMessage();
        return buildResponse(HttpStatus.FORBIDDEN, message, request);
    }

    /** V23 (UM-FR-32): a blocked account with the right password. */
    /** V23 (UM-FR-24): a used, replaced or expired invitation link. */
    @ExceptionHandler(InvitationGoneException.class)
    public ResponseEntity<ProblemDetail> handleInvitationGone(InvitationGoneException exception, HttpServletRequest request) {
        return buildResponse(HttpStatus.GONE, exception.getMessage(), request);
    }

    /** V93 (FR-93-30): every sign-in link that cannot be used gets the same answer. */
    @ExceptionHandler(EmailSignInGoneException.class)
    public ResponseEntity<ProblemDetail> handleEmailSignInGone(EmailSignInGoneException exception, HttpServletRequest request) {
        return buildResponse(HttpStatus.GONE, exception.getMessage(), request);
    }

    /** V24 (SA-FR-10 to SA-FR-12): the method is turned off; the message names the one to use. */
    @ExceptionHandler(SignInMethodOffException.class)
    public ResponseEntity<ProblemDetail> handleSignInMethodOff(SignInMethodOffException exception, HttpServletRequest request) {
        return buildResponse(HttpStatus.FORBIDDEN, exception.getMessage(), request);
    }

    @ExceptionHandler(AccountBlockedException.class)
    public ResponseEntity<ProblemDetail> handleAccountBlocked(AccountBlockedException exception, HttpServletRequest request) {
        return buildResponse(HttpStatus.FORBIDDEN, exception.getMessage(), request);
    }

    @ExceptionHandler({BadCredentialsException.class, AuthenticationException.class})
    public ResponseEntity<ProblemDetail> handleAuthentication(
            RuntimeException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.UNAUTHORIZED, "Invalid email or password.", request);
    }

    /**
     * A request to a path with no controller mapping — e.g. the frontend calling
     * an endpoint a stale backend doesn't have yet. That is "not found", not a
     * server fault, and must not be swallowed by the catch-all below as a 500.
     */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ProblemDetail> handleNoResource(
            NoResourceFoundException exception,
            HttpServletRequest request
    ) {
        return buildResponse(HttpStatus.NOT_FOUND, "No endpoint for " + request.getRequestURI(), request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(
            Exception exception,
            HttpServletRequest request
    ) {
        // Log the real cause: the client only ever sees a generic message, so
        // without this the actual exception (a failed query, a missing table)
        // would be invisible and impossible to diagnose.
        ResponseEntity<ProblemDetail> response = buildResponse(HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong on our side. If it keeps happening, report it with the reference.", request);
        log.error("Unhandled exception on {} {} [ref {}]", request.getMethod(), request.getRequestURI(),
                Problems.reference(response.getBody()), exception);
        return response;
    }

    /**
     * V10 (SEC-10-01, SEC-10-02): the database could not be reached or timed
     * out. The request is refused, never let through, and the client gets a
     * safe message and a reference; the real cause, which may name tables or
     * SQL, goes only to the server log.
     */
    @ExceptionHandler({DataAccessResourceFailureException.class, QueryTimeoutException.class,
            CannotCreateTransactionException.class, TransientDataAccessException.class})
    public ResponseEntity<ProblemDetail> handleDataUnavailable(Exception exception, HttpServletRequest request) {
        ResponseEntity<ProblemDetail> response = buildResponse(HttpStatus.SERVICE_UNAVAILABLE,
                "The service is busy or briefly unavailable. Try again in a moment.", request);
        log.error("Data store unavailable on {} {} [ref {}]", request.getMethod(), request.getRequestURI(),
                Problems.reference(response.getBody()), exception);
        return response;
    }

    private ResponseEntity<ProblemDetail> buildResponse(
            HttpStatus status,
            String message,
            HttpServletRequest request
    ) {
        return Problems.answer(Problems.of(status, message, request.getRequestURI()));
    }
}
