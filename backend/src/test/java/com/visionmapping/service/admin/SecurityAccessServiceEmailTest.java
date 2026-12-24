package com.visionmapping.service.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.SecurityAccessUpdateRequest;
import com.visionmapping.dto.response.EmailSignInUsage;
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
import com.visionmapping.service.emailsignin.EmailSignInSwitches;
import com.visionmapping.service.oauth.GoogleOAuthSettings;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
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
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

/** V93 (FR-93-01 to FR-93-12): the two email switches on the Security access page, and the check per method. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SecurityAccessServiceEmailTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");
    private static final long SESSION_ID = 55L;

    @Mock private SecuritySettingsRepository repository;
    @Mock private PermissionService permissions;
    @Mock private EntityLookup lookup;
    @Mock private GoogleOAuthSettings googleSettings;
    @Mock private StepUpService stepUpService;
    @Mock private AuthSessionRepository sessions;
    @Mock private SecurityEventService securityEvents;
    @Mock private RequestRateLimiter rateLimiter;
    @Mock private com.visionmapping.service.twofactor.TwoFactorRequirementService twoFactorRequirement;
    @Mock private EmailSignInSwitches emailSwitches;
    @Mock private com.visionmapping.service.passkey.BiometricSupport biometric;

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
        when(permissions.require(any(), any(), anyString())).thenReturn(admin);
        when(permissions.requireAny(eq(admin), anyString(), any(Permission[].class))).thenReturn(admin);
        when(permissions.has(admin, Permission.MANAGE_ROLES)).thenReturn(true);
        when(googleSettings.enabled()).thenReturn(true);
        when(stepUpService.active()).thenReturn(true);
        when(emailSwitches.mailAvailable()).thenReturn(true);
        when(emailSwitches.usage()).thenReturn(new EmailSignInUsage(4, 2, 1));
        when(emailSwitches.offered(anyBoolean(), anyBoolean())).thenReturn("OFF");
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                new AppUserPrincipal(admin, SESSION_ID), null, List.of()));
    }

    @AfterEach
    void signOut() {
        SecurityContextHolder.clearContext();
    }

    private static SecurityAccessUpdateRequest email(Boolean on, Boolean forUsers) {
        return new SecurityAccessUpdateRequest(true, true, null, "Trying email sign-in first", null, null, on, forUsers);
    }

    @Test
    void bothSwitchesStartOffAndTheViewShowsThemWithTheCounts() {
        var view = service.view();
        assertThat(view.emailSignIn()).isFalse();
        assertThat(view.emailForUsers()).isFalse();
        assertThat(view.emailAvailable()).isTrue();
        assertThat(view.email()).isEqualTo(new EmailSignInUsage(4, 2, 1));
    }

    @Test
    void turningSwitchOneOnNeedsAWorkingMailServerAndIsRefusedBeforeTheStepUpCode() {
        when(emailSwitches.mailAvailable()).thenReturn(false);
        assertThatThrownBy(() -> service.update(email(true, null)))
                .isInstanceOf(StateConflictException.class)
                .hasMessage("Email is not set up on this server, so email sign-in cannot be turned on.");
        verify(stepUpService, never()).requireFromRequest(any());
        assertThat(row.isEmailSignIn()).isFalse();
    }

    @Test
    void turningSwitchOneOnSavesLogsTheChangeAndEndsNothing() {
        service.update(email(true, null));

        verify(stepUpService).requireFromRequest(StepUpAction.ADMIN_SECURITY_ACCESS);
        assertThat(row.isEmailSignIn()).isTrue();
        assertThat(row.isEmailForUsers()).isFalse();
        verify(emailSwitches, never()).switchedOff(anyBoolean(), any());
        verify(securityEvents).record(SecurityEventType.SECURITY_ACCESS_CHANGED, SecurityOutcome.SUCCESS, "security-settings", null,
                "password on, Google on, two-step PRIVILEGED -> password on, Google on, two-step PRIVILEGED; "
                        + "email sign-in off -> email sign-in on for admins only; 0 sessions ended; reason: Trying email sign-in first");
    }

    @Test
    void switchTwoKeepsItsValueWhileSwitchOneIsOffAndAMissingFieldMeansNoChange() {
        row.setEmailSignIn(true);
        row.setEmailForUsers(true);
        when(emailSwitches.switchedOff(true, SESSION_ID)).thenReturn(3);

        service.update(email(false, null));

        assertThat(row.isEmailSignIn()).isFalse();
        assertThat(row.isEmailForUsers()).isTrue();
        verify(emailSwitches).switchedOff(true, SESSION_ID);
        verify(securityEvents).record(eq(SecurityEventType.SECURITY_ACCESS_CHANGED), eq(SecurityOutcome.SUCCESS),
                eq("security-settings"), isNull(), org.mockito.ArgumentMatchers.contains(
                        "email sign-in on for everyone -> email sign-in off (other users on); 3 sessions ended"));
    }

    @Test
    void turningSwitchTwoOffEndsOnlyOtherUsersSessions() {
        row.setEmailSignIn(true);
        row.setEmailForUsers(true);
        service.update(email(null, false));
        verify(emailSwitches).switchedOff(false, SESSION_ID);
        assertThat(row.isEmailSignIn()).isTrue();
        assertThat(row.isEmailForUsers()).isFalse();
    }

    @Test
    void theSameEmailValuesAreNothingToChange() {
        row.setEmailSignIn(true);
        assertThatThrownBy(() -> service.update(email(true, false))).isInstanceOf(BusinessRuleException.class)
                .hasMessage("Nothing to change.");
        assertThatThrownBy(() -> service.update(email(null, null))).isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void theV24RequestKeepsBothEmailSwitches() {
        row.setEmailSignIn(true);
        row.setEmailForUsers(true);
        when(twoFactorRequirement.available()).thenReturn(true);
        when(twoFactorRequirement.scopeChanged(TwoFactorScope.EVERYONE)).thenReturn(0);
        service.update(new SecurityAccessUpdateRequest(true, true, "EVERYONE", "Two-step for everyone"));
        assertThat(row.isEmailSignIn()).isTrue();
        assertThat(row.isEmailForUsers()).isTrue();
        verify(emailSwitches, never()).switchedOff(anyBoolean(), any());
    }

    @Test
    void passwordStillHasToStayOnBecauseEmailSignInIsNeverTheOnlyWayIn() {
        row.setEmailSignIn(true);
        row.setEmailForUsers(true);
        assertThatThrownBy(() -> service.update(new SecurityAccessUpdateRequest(false, false, null, "Email only from now")))
                .isInstanceOf(BusinessRuleException.class).hasMessage("At least one sign-in method must stay on.");
    }

    @ParameterizedTest(name = "email on {0}, others {1}, admin {2} -> {3}")
    @CsvSource({
            "false, false, true, false",
            "false, true, true, false",
            "false, true, false, false",
            "true, false, true, true",
            "true, false, false, false",
            "true, true, false, true",
            "true, true, true, true",
    })
    void whoMayUseEmailSignInFollowsBothSwitches(boolean email, boolean forUsers, boolean admin, boolean allowed) {
        var settings = new SecurityAccessService.Settings(true, true, TwoFactorScope.PRIVILEGED, email, forUsers);
        assertThat(settings.allows(SignInOrigin.EMAIL, admin)).isEqualTo(allowed);
    }

    @Test
    void everyMethodHasItsOwnRuleSoEmailNeverFollowsThePasswordSwitch() {
        var passwordOnly = new SecurityAccessService.Settings(true, false, TwoFactorScope.PRIVILEGED);
        assertThat(passwordOnly.allows(SignInOrigin.PASSWORD)).isTrue();
        assertThat(passwordOnly.allows(SignInOrigin.GOOGLE)).isFalse();
        assertThat(passwordOnly.allows(SignInOrigin.EMAIL)).isFalse();
        assertThat(passwordOnly.allows(SignInOrigin.GOOGLE, true)).isTrue();
        assertThat(passwordOnly.allows(SignInOrigin.EMAIL, true)).isFalse();
        for (SignInOrigin method : SignInOrigin.values()) {
            assertThat(SecurityAccessService.offMessage(method)).isNotBlank();
        }
        assertThat(SecurityAccessService.offMessage(SignInOrigin.EMAIL)).isEqualTo(SignInMethodOffException.EMAIL_OFF);
    }

    @Test
    void switchOneOffRefusesEvenAnAdmin() {
        AppUser participant = AppUser.builder().id(8L).role("USER").build();
        assertThat(service.allows(admin, SignInOrigin.EMAIL)).isFalse();
        assertThatThrownBy(() -> service.requireAllowed(admin, SignInOrigin.EMAIL)).hasMessage(SignInMethodOffException.EMAIL_OFF);
        row.setEmailSignIn(true);
        assertThat(service.allows(admin, SignInOrigin.EMAIL)).isTrue();
        assertThat(service.allows(participant, SignInOrigin.EMAIL)).isFalse();
        row.setEmailForUsers(true);
        assertThat(service.allows(participant, SignInOrigin.EMAIL)).isTrue();
    }

    @Test
    void thePublicListSaysWhoCanUseEmailSignIn() {
        row.setEmailSignIn(true);
        when(emailSwitches.offered(true, false)).thenReturn("ADMINS");
        assertThat(service.publicMethods().email()).isEqualTo("ADMINS");
    }
}
