package com.visionmapping.service.behaviour;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.UserTwoFactor;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.UserTwoFactorRepository;
import com.visionmapping.security.AppUserPrincipal;
import com.visionmapping.service.stepup.StepUpService;
import java.time.Clock;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * V92: the signed-in session a behaviour check request belongs to, and
 * whether that session may teach the profile (FR-92-28).
 */
@Component
@RequiredArgsConstructor
public class BehaviourSessions {

    private final AuthSessionRepository sessions;
    private final UserTwoFactorRepository twoFactor;
    private final StepUpService stepUpService;
    private final Clock clock;

    /** The id of the session behind this request; empty for a request without one (for example the Claude connector). */
    public Optional<Long> currentId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        Long sessionId = authentication != null && authentication.getPrincipal() instanceof AppUserPrincipal principal
                ? principal.getSessionId() : null;
        return Optional.ofNullable(sessionId);
    }

    /** The open session behind this request. */
    public Optional<AuthSession> current() {
        return currentId().flatMap(sessions::findById).filter(session -> session.isActive(clock.instant()));
    }

    /**
     * FR-92-28: learning only in a session where the person passed two-step
     * sign-in or "Verify it's you", so a stranger cannot teach the profile.
     * Without a way to send codes (D-20-4) nothing better is possible, so the
     * session may teach. V91 (FR-92-33): a session opened with a fingerprint or
     * face device was checked on that device, so it may teach too.
     */
    public boolean mayTeach(AppUser user, @Nullable AuthSession session) {
        if (session == null) {
            return false;
        }
        if (session.getVerifiedUntil() != null || session.getBehaviourVerifiedAt() != null || !stepUpService.active()
                || session.getSignInMethod() == com.visionmapping.entity.enums.SignInOrigin.BIOMETRIC) {
            return true;
        }
        return twoFactor.findById(user.getId()).map(UserTwoFactor::isEnabled).orElse(false);
    }
}
