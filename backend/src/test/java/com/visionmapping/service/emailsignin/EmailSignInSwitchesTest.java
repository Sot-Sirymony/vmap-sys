package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.response.EmailSignInUsage;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.EmailSignInRequestRepository;
import com.visionmapping.security.PermissionService;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** V93 (FR-93-04, FR-93-07, FR-93-09, FR-93-15). */
class EmailSignInSwitchesTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");

    private final EmailSignInMailer mailer = mock(EmailSignInMailer.class);
    private final EmailSignInRequestRepository requests = mock(EmailSignInRequestRepository.class);
    private final AuthSessionRepository sessions = mock(AuthSessionRepository.class);
    private final EmailSignInSwitches switches = new EmailSignInSwitches(mailer, requests, sessions,
            PermissionService.withBuiltInRoles(), Clock.fixed(NOW, ZoneOffset.UTC));

    @Test
    void switchOneOffCancelsEveryRequestAndEndsEveryEmailSessionButTheAdminsOwn() {
        when(sessions.revokeBySignInMethodForEveryone(SignInOrigin.EMAIL, 9L, EmailSignInSwitches.SESSION_ENDED_REASON, NOW)).thenReturn(4);
        assertThat(switches.switchedOff(true, 9L)).isEqualTo(4);
        verify(requests).cancelAllOpen(NOW);
        verify(requests, never()).cancelOpenExceptRoles(any(), any());
    }

    @Test
    void switchTwoOffCancelsAndEndsOnlyForPeopleWhoAreNotAdmins() {
        when(sessions.revokeBySignInMethod(SignInOrigin.EMAIL, "ADMIN", EmailSignInSwitches.SESSION_ENDED_REASON, NOW)).thenReturn(2);
        assertThat(switches.switchedOff(false, 9L)).isEqualTo(2);
        verify(requests).cancelOpenExceptRoles(Set.of("ADMIN"), NOW);
        verify(requests, never()).cancelAllOpen(any());
    }

    @Test
    void theCountsComeFromTheLogTheSessionsAndTheSafetyRules() {
        when(requests.countPeopleSignedInSince(NOW.minus(Duration.ofDays(30)))).thenReturn(5L);
        when(sessions.countOpenBySignInMethod(SignInOrigin.EMAIL, NOW)).thenReturn(3L);
        when(requests.countPrivilegedWithoutApp(any())).thenReturn(2L);
        when(requests.countWithEmailSecondStep()).thenReturn(1L);
        assertThat(switches.usage()).isEqualTo(new EmailSignInUsage(5, 3, 3));
    }

    @Test
    void theSignInPageIsOfferedEmailOnlyWithAMailServer() {
        when(mailer.available()).thenReturn(true);
        assertThat(switches.mailAvailable()).isTrue();
        assertThat(switches.offered(false, true)).isEqualTo("OFF");
        assertThat(switches.offered(true, false)).isEqualTo("ADMINS");
        assertThat(switches.offered(true, true)).isEqualTo("EVERYONE");
        when(mailer.available()).thenReturn(false);
        assertThat(switches.offered(true, true)).isEqualTo("OFF");
    }
}
