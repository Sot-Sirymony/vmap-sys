package com.visionmapping.service.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.SecurityAccessUpdateRequest;
import com.visionmapping.dto.response.SecurityAccessResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.SecuritySettings;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.entity.enums.TwoFactorScope;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.SignInMethodOffException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.SecuritySettingsRepository;
import com.visionmapping.security.AppUserPrincipal;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.oauth.GoogleOAuthSettings;
import com.visionmapping.service.passkey.BiometricSupport;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.service.twofactor.TwoFactorRequirementService;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** V91 (BRD 91.0.0) phase 2: the two switches, the rule per method, and the sessions each switch ends. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SecurityAccessBiometricTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");
    private static final String REASON = "Trying passkeys with the admins first";

    @Mock private SecuritySettingsRepository repository;
    @Mock private PermissionService permissions;
    @Mock private EntityLookup lookup;
    @Mock private GoogleOAuthSettings googleSettings;
    @Mock private StepUpService stepUpService;
    @Mock private AuthSessionRepository sessions;
    @Mock private SecurityEventService securityEvents;
    @Mock private RequestRateLimiter rateLimiter;
    @Mock private TwoFactorRequirementService twoFactorRequirement;
    @Mock private BiometricSupport biometric;
    @Mock private com.visionmapping.service.emailsignin.EmailSignInSwitches emailSwitches;

    private SecurityAccessService service;
    private SecuritySettings row;
    private final AppUser admin = AppUser.builder().id(7L).fullName("Admin A").role("ADMIN").build();

    @BeforeEach
    void setUp() {
        service = new SecurityAccessService(repository, permissions, lookup, googleSettings, stepUpService, sessions,
                securityEvents, rateLimiter, twoFactorRequirement, Clock.fixed(NOW, ZoneOffset.UTC), biometric, emailSwitches);
        row = new SecuritySettings();
        row.setId(SecuritySettings.SINGLE_ROW_ID);
        row.setPasswordSignIn(true);
        row.setGoogleSignIn(true);
        row.setTwoFactorScope(TwoFactorScope.PRIVILEGED);
        when(repository.findById(SecuritySettings.SINGLE_ROW_ID)).thenReturn(Optional.of(row));
        when(lookup.currentUser()).thenReturn(admin);
        when(permissions.require(eq(admin), eq(Permission.MANAGE_ROLES), anyString())).thenReturn(admin);
        when(permissions.requireAny(eq(admin), anyString(), any(Permission[].class))).thenReturn(admin);
        when(permissions.has(admin, Permission.MANAGE_ROLES)).thenReturn(true);
        when(googleSettings.enabled()).thenReturn(true);
        when(stepUpService.active()).thenReturn(true);
        when(biometric.available()).thenReturn(true);
        when(biometric.usage(NOW)).thenReturn(new SecurityAccessResponse.BiometricUsage(3, 4, 2, 1));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    /** BR-91-1, BR-91-2, FR-91-03, D-91-8: every combination of the two switches with every kind of role. */
    @ParameterizedTest(name = "switch 1 {0}, switch 2 {1}, {2} -> {3}")
    @CsvSource({
            "false, false, ADMIN, false", "false, false, COACH, false", "false, false, USER, false", "false, false, MENTOR_X, false",
            "false, true, ADMIN, false", "false, true, COACH, false", "false, true, USER, false", "false, true, MENTOR_X, false",
            "true, false, ADMIN, true", "true, false, COACH, false", "true, false, USER, false", "true, false, MENTOR_X, false",
            "true, true, ADMIN, true", "true, true, COACH, true", "true, true, USER, true", "true, true, MENTOR_X, true"})
    void biometricAllowedFollowsBothSwitchesAndTheRole(boolean switch1, boolean switch2, String role, boolean expected) {
        row.setBiometricSignIn(switch1);
        row.setBiometricForUsers(switch2);
        AppUser person = AppUser.builder().id(9L).role(role).build();
        assertThat(service.biometricAllowed(person)).isEqualTo(expected);
        assertThat(service.allows(person, SignInOrigin.BIOMETRIC)).isEqualTo(expected);
    }

    @Test
    void aServerWithoutThePasskeyAddressAllowsNobody() {
        row.setBiometricSignIn(true);
        row.setBiometricForUsers(true);
        when(biometric.available()).thenReturn(false);
        assertThat(service.biometricMode()).isEqualTo(SecurityAccessService.BiometricMode.OFF);
        assertThat(service.biometricAllowed(admin)).isFalse();
        assertThatThrownBy(() -> service.requireAllowed(admin, SignInOrigin.BIOMETRIC))
                .isInstanceOf(SignInMethodOffException.class).hasMessage(SignInMethodOffException.BIOMETRIC_OFF);
    }

    @Test
    void theModeIsOffAdminsOrEveryoneAndThePublicListSaysWhich() {
        assertThat(service.publicMethods().biometric()).isEqualTo("OFF");
        row.setBiometricSignIn(true);
        assertThat(service.publicMethods().biometric()).isEqualTo("ADMINS");
        row.setBiometricForUsers(true);
        assertThat(service.publicMethods().biometric()).isEqualTo("EVERYONE");
        when(repository.findById(SecuritySettings.SINGLE_ROW_ID)).thenReturn(Optional.empty());
        assertThat(service.biometricMode()).isEqualTo(SecurityAccessService.BiometricMode.OFF);
    }

    /** FR-91-13, G-91-3: each method has its own rule and its own message; none falls back to password. */
    @ParameterizedTest
    @EnumSource(SignInOrigin.class)
    void everySignInMethodHasItsOwnRule(SignInOrigin method) {
        var settings = new SecurityAccessService.Settings(false, false, TwoFactorScope.PRIVILEGED);
        assertThat(settings.allows(method)).isFalse();
        assertThat(SecurityAccessService.offMessage(method, false)).isNotBlank();
        assertThat(SecurityAccessService.offMessage(method, true)).isNotBlank();
        if (method != SignInOrigin.PASSWORD) {
            assertThat(SecurityAccessService.offMessage(method, false)).isNotEqualTo(SignInMethodOffException.PASSWORD_OFF);
        }
        if (method != SignInOrigin.BIOMETRIC) {
            boolean email = method == SignInOrigin.EMAIL;
            var only = new SecurityAccessService.Settings(method == SignInOrigin.PASSWORD, method == SignInOrigin.GOOGLE,
                    TwoFactorScope.PRIVILEGED, email, email);
            assertThat(only.allows(method)).isTrue();
        }
    }

    @Test
    void biometricIsNeverAWayToSignUpAndPasswordNoLongerDecidesForIt() {
        row.setPasswordSignIn(true);
        assertThatThrownBy(() -> service.requireSignUpAllowed(SignInOrigin.BIOMETRIC))
                .hasMessage(SignInMethodOffException.BIOMETRIC_OFF);
        AppUser participant = AppUser.builder().id(8L).role("USER").build();
        // Before V91, a third method silently followed the password switch (G-91-3).
        assertThat(service.allows(participant, SignInOrigin.PASSWORD)).isTrue();
        assertThat(service.allows(participant, SignInOrigin.BIOMETRIC)).isFalse();
    }

    @Test
    void turningSwitchOneOnNeedsTheCodeAndIsLoggedWithOldAndNewValues() {
        var answer = service.update(new SecurityAccessUpdateRequest(true, true, null, REASON, true, null, null, null));

        verify(stepUpService).requireFromRequest(StepUpAction.ADMIN_SECURITY_ACCESS);
        verify(securityEvents).record(SecurityEventType.SECURITY_ACCESS_CHANGED, SecurityOutcome.SUCCESS, "security-settings", null,
                "password on, Google on, two-step PRIVILEGED -> password on, Google on, two-step PRIVILEGED; "
                        + "biometric off -> admins only; 0 sessions ended; reason: " + REASON);
        verify(sessions, never()).revokeBySignInMethodForEveryone(any(), any(), anyString(), any());
        assertThat(row.isBiometricSignIn()).isTrue();
        assertThat(row.isBiometricForUsers()).isFalse();
        assertThat(answer.biometricSignIn()).isTrue();
        assertThat(answer.biometricAvailable()).isTrue();
        assertThat(answer.biometric().devices()).isEqualTo(4);
    }

    @Test
    void missingFieldsChangeNothingSoAnOlderPageCannotTurnItOff() {
        row.setBiometricSignIn(true);
        row.setBiometricForUsers(true);
        when(twoFactorRequirement.available()).thenReturn(true);

        service.update(new SecurityAccessUpdateRequest(true, true, "EVERYONE", REASON));

        assertThat(row.isBiometricSignIn()).isTrue();
        assertThat(row.isBiometricForUsers()).isTrue();
        verify(sessions, never()).revokeBySignInMethod(eq(SignInOrigin.BIOMETRIC), anyString(), anyString(), any());
        assertThatThrownBy(() -> service.update(new SecurityAccessUpdateRequest(true, true, "EVERYONE", REASON, null, null, null, null)))
                .isInstanceOf(BusinessRuleException.class).hasMessage("Nothing to change.");
    }

    @Test
    void switchOneCannotBeTurnedOnBeforeTheServerIsSetUpAndTheCodeIsNotUsed() {
        when(biometric.available()).thenReturn(false);
        assertThatThrownBy(() -> service.update(new SecurityAccessUpdateRequest(true, true, null, REASON, true, true, null, null)))
                .isInstanceOf(StateConflictException.class).hasMessageContaining("not set up on this server");
        verify(stepUpService, never()).requireFromRequest(any());
        verify(securityEvents, never()).record(any(), any(), anyString(), isNull(), anyString());
        // Switch 2 alone may still be changed: it keeps its value for later (FR-91-02).
        service.update(new SecurityAccessUpdateRequest(true, true, null, REASON, false, true, null, null));
        assertThat(row.isBiometricForUsers()).isTrue();
    }

    @Test
    void switchOneOffEndsEveryBiometricSessionAdminsIncludedButNotTheOneMakingTheChange() {
        row.setBiometricSignIn(true);
        row.setBiometricForUsers(true);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                new AppUserPrincipal(admin, 55L), null, List.of()));
        when(sessions.revokeBySignInMethodForEveryone(SignInOrigin.BIOMETRIC, 55L, SecurityAccessService.SESSION_ENDED_REASON, NOW))
                .thenReturn(14);

        service.update(new SecurityAccessUpdateRequest(true, true, null, REASON, false, null, null, null));

        // Switch 2 keeps its value while switch 1 is off (FR-91-02).
        assertThat(row.isBiometricForUsers()).isTrue();
        verify(sessions, never()).revokeBySignInMethod(eq(SignInOrigin.BIOMETRIC), anyString(), anyString(), any());
        verify(securityEvents).record(eq(SecurityEventType.SECURITY_ACCESS_CHANGED), eq(SecurityOutcome.SUCCESS),
                eq("security-settings"), isNull(), eq("password on, Google on, two-step PRIVILEGED -> password on, Google on, "
                        + "two-step PRIVILEGED; biometric everyone -> off; 14 sessions ended; reason: " + REASON));
    }

    @Test
    void switchTwoOffEndsTheSessionsOfPeopleWhoAreNotAdmins() {
        row.setBiometricSignIn(true);
        row.setBiometricForUsers(true);
        when(sessions.revokeBySignInMethod(SignInOrigin.BIOMETRIC, "ADMIN", SecurityAccessService.SESSION_ENDED_REASON, NOW))
                .thenReturn(5);

        service.update(new SecurityAccessUpdateRequest(true, true, null, REASON, true, false, null, null));

        verify(sessions, never()).revokeBySignInMethodForEveryone(any(), any(), anyString(), any());
        verify(securityEvents).record(eq(SecurityEventType.SECURITY_ACCESS_CHANGED), eq(SecurityOutcome.SUCCESS),
                eq("security-settings"), isNull(), org.mockito.ArgumentMatchers.contains("biometric everyone -> admins only; 5 sessions ended"));
    }

    @Test
    void theAtLeastOneMethodRuleNeverCountsBiometrics() {
        row.setBiometricSignIn(true);
        assertThatThrownBy(() -> service.update(new SecurityAccessUpdateRequest(false, false, null, REASON, true, true, null, null)))
                .isInstanceOf(BusinessRuleException.class).hasMessage("At least one sign-in method must stay on.");
    }
}
