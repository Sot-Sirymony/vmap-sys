package com.visionmapping.config;

import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.exception.TwoFactorException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.BehaviourSessionRepository;
import com.visionmapping.security.AppUserPrincipal;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.behaviour.BehaviourSessions;
import com.visionmapping.service.behaviour.BehaviourSettingsService;
import com.visionmapping.service.behaviour.BehaviourWeekCounter;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.web.ApiPaths;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * V92 (BRD V92.0.0, FR-92-34 to FR-92-36): while the behaviour check asks a
 * session to verify, every other API call answers 403 BEHAVIOUR_CHECK_REQUIRED,
 * so the page keeps what was typed and asks for "Verify it's you". Five wrong
 * codes end this one session (the person's other sessions stay open), email the
 * person and are logged. Reads the switches first, so with the check off or on
 * "Only record" it costs one small read.
 */
@Component
@RequiredArgsConstructor
public class BehaviourCheckInterceptor implements HandlerInterceptor {

    public static final String REQUIRED = "BEHAVIOUR_CHECK_REQUIRED";
    public static final String ENDED = "BEHAVIOUR_SESSION_ENDED";
    /** FR-92-36. */
    static final int WRONG_TRIES = 5;
    static final String ENDED_REASON = "behaviour check not verified";

    /** What "Verify it's you", the behaviour check itself, sign-out and drawing the page need. */
    static final List<String> ALLOWED_PREFIXES = Stream.concat(Stream.of(ApiPaths.HEALTH), Arrays.stream(ApiPaths.underBothPrefixes(
            "/account/step-up",
            "/account/behaviour-check",
            "/auth/",
            "/ui-text",
            "/preferences/appearance"))).toList();

    private final BehaviourSettingsService settings;
    private final BehaviourSessions sessions;
    private final BehaviourSessionRepository sessionChanges;
    private final BehaviourWeekCounter weekCounter;
    private final SecurityEventService securityEvents;
    private final AccountNotices notices;
    private final AppUserRepository users;
    private final Clock clock;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof AppUserPrincipal principal)
                || principal.getSessionId() == null) {
            return true;
        }
        BehaviourSettingsService.Switches switches = settings.switches();
        if (!switches.check() || switches.action() != BehaviourAction.ASK) {
            return true;
        }
        Optional<AuthSession> session = sessions.current();
        if (session.isEmpty() || session.get().getBehaviourCheckRequiredAt() == null) {
            return true;
        }
        AuthSession asked = session.get();
        if (sessionChanges.wrongTriesSince(asked.getId(), StepUpAction.BEHAVIOUR_CHECK, asked.getBehaviourCheckRequiredAt())
                >= WRONG_TRIES) {
            endSession(principal.getId(), asked.getId());
            throw new TwoFactorException(HttpStatus.UNAUTHORIZED, ENDED,
                    "This session was ended because \"Verify it's you\" was not passed. Please sign in again.", null);
        }
        String path = request.getRequestURI();
        if (ALLOWED_PREFIXES.stream().anyMatch(path::startsWith)) {
            return true;
        }
        throw new TwoFactorException(HttpStatus.FORBIDDEN, REQUIRED, "Verify it's you to go on.", null);
    }

    private void endSession(Long userId, Long sessionId) {
        Instant now = clock.instant();
        if (sessionChanges.endSession(sessionId, now, ENDED_REASON) == 0) {
            return;
        }
        securityEvents.record(SecurityEventType.BEHAVIOUR_SESSION_ENDED, SecurityOutcome.DENIED, "session", sessionId,
                "5 wrong codes");
        weekCounter.add(BehaviourWeekCounter.Kind.FAILED);
        users.findById(userId).ifPresent(user -> notices.changed(AccountNotice.Kind.BEHAVIOUR_SESSION_ENDED, user));
    }
}
