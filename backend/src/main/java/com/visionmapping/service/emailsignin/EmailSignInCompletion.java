package com.visionmapping.service.emailsignin;

import com.visionmapping.dto.response.SignInAnswer;
import com.visionmapping.dto.response.TwoFactorChallengeResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.AuthService;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.twofactor.SignInChallengeService;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V93 (FR-93-16): what happens after a right link or code. Email sign-in is the
 * first step only: with an authenticator app, its code is asked for next, exactly
 * as after a password, with the same trusted-device rule.
 */
@Component
@RequiredArgsConstructor
public class EmailSignInCompletion {

    private final SignInChallengeService signInChallenges;
    private final AuthSessionService authSessions;
    private final SecurityEventService securityEvents;

    /** The session, or the second step. */
    public SignInAnswer complete(AppUser user, boolean remember, String returnPath, @Nullable String deviceToken, String how) {
        Optional<TwoFactorChallengeResponse> challenge = signInChallenges.start(user, remember, returnPath,
                SignInOrigin.EMAIL, deviceToken);
        if (challenge.isPresent()) {
            return challenge.get();
        }
        securityEvents.recordFor(user.getId(), SecurityEventType.EMAIL_SIGN_IN_SUCCEEDED, SecurityOutcome.SUCCESS,
                how + ", " + (remember ? "remember me" : "this tab only"));
        return AuthService.response(authSessions.open(user, remember, SignInOrigin.EMAIL));
    }
}
