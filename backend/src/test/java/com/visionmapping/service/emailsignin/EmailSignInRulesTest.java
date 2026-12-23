package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.UserTwoFactor;
import com.visionmapping.entity.enums.TwoFactorMethod;
import com.visionmapping.entity.enums.TwoFactorScope;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.UserTwoFactorRepository;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.admin.SecurityAccessService;
import com.visionmapping.service.emailsignin.EmailSignInRules.Refusal;
import com.visionmapping.service.twofactor.TwoFactorProperties;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** V93 (BRD section 7, "Who can use it, when both switches are on"; FR-93-13, FR-93-17, FR-93-18, FR-93-20). */
class EmailSignInRulesTest {

    private final SecurityAccessService securityAccess = mock(SecurityAccessService.class);
    private final UserTwoFactorRepository twoFactor = mock(UserTwoFactorRepository.class);

    private EmailSignInRules rules(boolean twoFactorOn) {
        return new EmailSignInRules(securityAccess, twoFactor, PermissionService.withBuiltInRoles(),
                new TwoFactorProperties(twoFactorOn, "secret", 5, 30, 14));
    }

    private void switches(boolean email, boolean forUsers) {
        when(securityAccess.settings()).thenReturn(new SecurityAccessService.Settings(true, true, TwoFactorScope.PRIVILEGED,
                email, forUsers));
    }

    private AppUser user(long id, String role, String secondStep) {
        AppUser user = AppUser.builder().id(id).role(role).status(UserStatus.ACTIVE).email(id + "@example.com").build();
        if (secondStep.equals("NONE")) {
            when(twoFactor.findById(id)).thenReturn(Optional.empty());
        } else {
            UserTwoFactor settings = new UserTwoFactor();
            settings.setUserId(id);
            settings.setMethod(TwoFactorMethod.valueOf(secondStep));
            settings.setEnabledAt(Instant.parse("2026-12-01T00:00:00Z"));
            when(twoFactor.findById(id)).thenReturn(Optional.of(settings));
        }
        return user;
    }

    @ParameterizedTest(name = "{0} with {1} -> {2}")
    @CsvSource({
            "USER, NONE, ",
            "USER, TOTP, ",
            "USER, EMAIL, EMAIL_SECOND_STEP",
            "ADMIN, TOTP, ",
            "COACH, TOTP, ",
            "ADMIN, NONE, PRIVILEGED_WITHOUT_APP",
            "COACH, NONE, PRIVILEGED_WITHOUT_APP",
    })
    void theTableOfWhoCanUseItWithBothSwitchesOn(String role, String secondStep, String refusal) {
        switches(true, true);
        Optional<Refusal> expected = refusal == null ? Optional.empty() : Optional.of(Refusal.valueOf(refusal));
        AppUser user = user(1L, role, secondStep);
        assertThat(rules(true).refusal(user)).isEqualTo(expected);
        assertThat(rules(true).allowed(user)).isEqualTo(expected.isEmpty());
    }

    @Test
    void switchOneOffRefusesEveryoneAndSwitchTwoOffRefusesAllButAdmins() {
        AppUser admin = user(2L, "ADMIN", "TOTP");
        AppUser participant = user(3L, "USER", "NONE");
        switches(false, true);
        assertThat(rules(true).refusal(admin)).contains(Refusal.OFF);
        assertThat(rules(true).refusal(participant)).contains(Refusal.OFF);
        switches(true, false);
        assertThat(rules(true).refusal(admin)).isEmpty();
        assertThat(rules(true).refusal(participant)).contains(Refusal.ADMINS_ONLY);
    }

    @Test
    void aBlockedAccountIsRefusedAndAnAppDoesNotCountWhenTwoStepIsOffOnTheServer() {
        switches(true, true);
        AppUser blocked = user(4L, "USER", "NONE");
        blocked.setStatus(UserStatus.DISABLED);
        assertThat(rules(true).refusal(blocked)).contains(Refusal.BLOCKED);
        AppUser coach = user(5L, "COACH", "TOTP");
        assertThat(rules(false).refusal(coach)).contains(Refusal.PRIVILEGED_WITHOUT_APP);
    }

    @Test
    void onlyTheSafetyRulesAreExplainedByEmail() {
        assertThat(Refusal.PRIVILEGED_WITHOUT_APP.explained()).isTrue();
        assertThat(Refusal.EMAIL_SECOND_STEP.explained()).isTrue();
        assertThat(Refusal.OFF.explained()).isFalse();
        assertThat(Refusal.ADMINS_ONLY.explained()).isFalse();
        assertThat(Refusal.BLOCKED.explained()).isFalse();
        assertThat(Refusal.PRIVILEGED_WITHOUT_APP.detail()).isEqualTo("privileged without app");
    }

    @org.junit.jupiter.api.Test
    void fr9316OnlyAnAuthenticatorAppThatWillBeAskedForCounts() {
        assertThat(rules(true).hasAuthenticatorApp(user(1, "USER", "TOTP"))).isTrue();
        assertThat(rules(false).hasAuthenticatorApp(user(1, "USER", "TOTP"))).as("two-step off on the server").isFalse();
        assertThat(rules(true).hasAuthenticatorApp(user(2, "USER", "EMAIL"))).isFalse();
        assertThat(rules(true).hasAuthenticatorApp(user(3, "USER", "NONE"))).isFalse();
    }
}
