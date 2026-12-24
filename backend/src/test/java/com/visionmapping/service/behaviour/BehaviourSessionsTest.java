package com.visionmapping.service.behaviour;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.UserTwoFactorRepository;
import com.visionmapping.service.stepup.StepUpService;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** V92 FR-92-28, with V91: which sessions may teach the behaviour profile. */
class BehaviourSessionsTest {

    private final UserTwoFactorRepository twoFactor = mock(UserTwoFactorRepository.class);
    private final StepUpService stepUpService = mock(StepUpService.class);
    private final AppUser user = AppUser.builder().id(5L).role("USER").build();
    private BehaviourSessions sessions;

    @BeforeEach
    void setUp() {
        when(stepUpService.active()).thenReturn(true);
        when(twoFactor.findById(5L)).thenReturn(Optional.empty());
        sessions = new BehaviourSessions(mock(AuthSessionRepository.class), twoFactor, stepUpService,
                Clock.fixed(Instant.parse("2026-12-24T00:00:00Z"), ZoneOffset.UTC));
    }

    @Test
    void noSessionNeverTeaches() {
        assertThat(sessions.mayTeach(user, null)).isFalse();
    }

    @Test
    void aPasswordSessionWithoutTwoStepOrVerifyDoesNotTeach() {
        AuthSession session = AuthSession.builder().signInMethod(SignInOrigin.PASSWORD).build();
        assertThat(sessions.mayTeach(user, session)).isFalse();
    }

    @Test
    void aSessionOpenedWithAFingerprintOrFaceDeviceTeaches() {
        AuthSession session = AuthSession.builder().signInMethod(SignInOrigin.BIOMETRIC).build();
        assertThat(sessions.mayTeach(user, session)).isTrue();
    }
}
