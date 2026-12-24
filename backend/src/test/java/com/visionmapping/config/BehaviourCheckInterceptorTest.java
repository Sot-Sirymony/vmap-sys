package com.visionmapping.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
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
import com.visionmapping.service.behaviour.BehaviourSettingsService.Switches;
import com.visionmapping.service.behaviour.BehaviourWeekCounter;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.stepup.StepUpAction;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** V92 (FR-92-34, FR-92-36): the gate on every API call while a session is asked to verify. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BehaviourCheckInterceptorTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");
    private static final Instant ASKED = NOW.minusSeconds(120);

    @Mock private BehaviourSettingsService settings;
    @Mock private BehaviourSessions sessions;
    @Mock private BehaviourSessionRepository sessionChanges;
    @Mock private BehaviourWeekCounter weekCounter;
    @Mock private SecurityEventService securityEvents;
    @Mock private AccountNotices notices;
    @Mock private AppUserRepository users;

    private final AppUser person = AppUser.builder().id(7L).email("p@example.com").role("USER").build();
    private final AuthSession session = AuthSession.builder().id(3L).behaviourCheckRequiredAt(ASKED).build();
    private BehaviourCheckInterceptor interceptor;

    @BeforeEach
    void setUp() {
        interceptor = new BehaviourCheckInterceptor(settings, sessions, sessionChanges, weekCounter, securityEvents, notices, users,
                Clock.fixed(NOW, ZoneOffset.UTC));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new AppUserPrincipal(person, 3L), null, List.of()));
        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.ASK));
        when(sessions.current()).thenReturn(Optional.of(session));
        when(users.findById(7L)).thenReturn(Optional.of(person));
        when(sessionChanges.endSession(eq(3L), any(), any())).thenReturn(1);
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void anAskedSessionMayOnlyVerifySignOutAndDrawThePage() {
        assertThatThrownBy(() -> pass("/api/v1/dreams")).isInstanceOfSatisfying(TwoFactorException.class, exception -> {
            assertThat(exception.getCode()).isEqualTo(BehaviourCheckInterceptor.REQUIRED);
            assertThat(exception.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
        });
        for (String path : List.of("/api/health", "/api/v1/account/step-up/request", "/api/account/behaviour-check/verify",
                "/api/v1/auth/logout", "/api/v1/ui-text", "/api/preferences/appearance")) {
            assertThat(pass(path)).as(path).isTrue();
        }
    }

    @Test
    void nothingIsHeldWithoutAskToVerifyARequestOrASignedInSession() {
        when(settings.switches()).thenReturn(new Switches(true, true, BehaviourAction.RECORD));
        assertThat(pass("/api/v1/dreams")).isTrue();
        when(settings.switches()).thenReturn(new Switches(false, false, BehaviourAction.ASK));
        assertThat(pass("/api/v1/dreams")).isTrue();
        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.ASK));
        session.setBehaviourCheckRequiredAt(null);
        assertThat(pass("/api/v1/dreams")).isTrue();
        when(sessions.current()).thenReturn(Optional.empty());
        assertThat(pass("/api/v1/dreams")).isTrue();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new AppUserPrincipal(person), null, List.of()));
        assertThat(pass("/api/v1/dreams")).isTrue();
        SecurityContextHolder.clearContext();
        assertThat(pass("/api/v1/dreams")).isTrue();
    }

    @Test
    void fiveWrongCodesEndThisSessionEmailThePersonAndAreLogged() {
        when(sessionChanges.wrongTriesSince(3L, StepUpAction.BEHAVIOUR_CHECK, ASKED)).thenReturn(5L);

        assertThatThrownBy(() -> pass("/api/v1/account/behaviour-check")).isInstanceOfSatisfying(TwoFactorException.class,
                exception -> {
                    assertThat(exception.getCode()).isEqualTo(BehaviourCheckInterceptor.ENDED);
                    assertThat(exception.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED);
                });
        verify(sessionChanges).endSession(3L, NOW, BehaviourCheckInterceptor.ENDED_REASON);
        verify(securityEvents).record(SecurityEventType.BEHAVIOUR_SESSION_ENDED, SecurityOutcome.DENIED, "session", 3L,
                "5 wrong codes");
        verify(weekCounter).add(BehaviourWeekCounter.Kind.FAILED);
        verify(notices).changed(AccountNotice.Kind.BEHAVIOUR_SESSION_ENDED, person);
    }

    @Test
    void anAlreadyEndedSessionIsNotCountedTwice() {
        when(sessionChanges.wrongTriesSince(anyLong(), any(), any())).thenReturn(7L);
        when(sessionChanges.endSession(eq(3L), any(), any())).thenReturn(0);

        assertThatThrownBy(() -> pass("/api/v1/dreams")).isInstanceOf(TwoFactorException.class);
        verify(weekCounter, never()).add(any());
        verify(notices, never()).changed(any(), any());
    }

    private boolean pass(String path) {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        return interceptor.preHandle(request, new MockHttpServletResponse(), new Object());
    }
}
