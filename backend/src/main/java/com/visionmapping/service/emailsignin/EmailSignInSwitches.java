package com.visionmapping.service.emailsignin;

import com.visionmapping.dto.response.EmailSignInUsage;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.EmailSignInRequestRepository;
import com.visionmapping.security.PermissionService;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V93 (FR-93-04, FR-93-07, FR-93-09, FR-93-15): what the Security access page
 * needs from email sign-in. Kept apart from {@code SecurityAccessService} so the
 * V24 service only gains one collaborator.
 */
@Component
@RequiredArgsConstructor
public class EmailSignInSwitches {

    /** Fits auth_sessions.revoked_reason (40). */
    static final String SESSION_ENDED_REASON = "email sign-in turned off";
    static final Duration RECENT = Duration.ofDays(30);
    private static final String ADMIN = UserRole.ADMIN.name();

    private final EmailSignInMailer mailer;
    private final EmailSignInRequestRepository requests;
    private final AuthSessionRepository sessions;
    private final PermissionService permissions;
    private final Clock clock;

    /** FR-93-07: switch 1 can be turned on only with a working mail server. */
    public boolean mailAvailable() {
        return mailer.available();
    }

    /**
     * FR-93-09: cancels every unused link and code, and ends the sessions opened
     * by email. {@code everyone} for switch 1 (Admins too, except the session
     * making the change); otherwise switch 2, for everyone who is not an Admin.
     *
     * @return the number of sessions ended
     */
    public int switchedOff(boolean everyone, @Nullable Long keepSessionId) {
        Instant now = clock.instant();
        if (everyone) {
            requests.cancelAllOpen(now);
            return sessions.revokeBySignInMethodForEveryone(SignInOrigin.EMAIL, keepSessionId, SESSION_ENDED_REASON, now);
        }
        requests.cancelOpenExceptRoles(Set.of(ADMIN), now);
        return sessions.revokeBySignInMethod(SignInOrigin.EMAIL, ADMIN, SESSION_ENDED_REASON, now);
    }

    /** FR-93-04: the counts on the card. */
    public EmailSignInUsage usage() {
        Instant now = clock.instant();
        return new EmailSignInUsage(
                requests.countPeopleSignedInSince(now.minus(RECENT)),
                sessions.countOpenBySignInMethod(SignInOrigin.EMAIL, now),
                requests.countPrivilegedWithoutApp(permissions.privilegedRoleKeys()) + requests.countWithEmailSecondStep());
    }

    /** FR-93-15: what the sign-in page offers. Without a mail server nothing works, so nothing is offered. */
    public String offered(boolean emailSignIn, boolean emailForUsers) {
        if (!emailSignIn || !mailAvailable()) {
            return "OFF";
        }
        return emailForUsers ? "EVERYONE" : "ADMINS";
    }
}
