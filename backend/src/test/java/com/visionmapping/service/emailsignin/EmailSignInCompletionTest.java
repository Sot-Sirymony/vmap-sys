package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.response.TwoFactorChallengeResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.twofactor.SignInChallengeService;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** V93 (FR-93-16): email is the first step only; an authenticator app is still asked for. */
class EmailSignInCompletionTest {

    private final SignInChallengeService challenges = mock(SignInChallengeService.class);
    private final AuthSessionService sessions = mock(AuthSessionService.class);
    private final SecurityEventService events = mock(SecurityEventService.class);
    private final EmailSignInCompletion completion = new EmailSignInCompletion(challenges, sessions, events);
    private final AppUser user = AppUser.builder().id(4L).email("owner@example.com").build();

    @Test
    void withAnAppTheSecondStepComesNext() {
        TwoFactorChallengeResponse challenge = new TwoFactorChallengeResponse(TwoFactorChallengeResponse.STATUS, "c", "APP", null,
                false, java.time.Instant.now());
        when(challenges.start(user, true, "/", SignInOrigin.EMAIL, "device")).thenReturn(Optional.of(challenge));
        assertThat(completion.complete(user, true, "/", "device", "link")).isSameAs(challenge);
        verify(sessions, never()).open(any(), any(Boolean.class), any());
    }

    @Test
    void withoutOneTheSessionOpensAsAnEmailSession() {
        when(challenges.start(user, false, "/", SignInOrigin.EMAIL, null)).thenReturn(Optional.empty());
        when(sessions.open(user, false, SignInOrigin.EMAIL))
                .thenReturn(new AuthSessionService.Tokens("a", "r", 900, user, java.util.List.of()));
        assertThat(completion.complete(user, false, "/", null, "code"))
                .isInstanceOfSatisfying(com.visionmapping.dto.response.AuthResponse.class, answer -> assertThat(answer.token()).isEqualTo("a"));
        verify(sessions).open(user, false, SignInOrigin.EMAIL);
        verify(events).recordFor(4L, SecurityEventType.EMAIL_SIGN_IN_SUCCEEDED, SecurityOutcome.SUCCESS, "code, this tab only");
    }
}
