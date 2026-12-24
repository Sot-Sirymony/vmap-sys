package com.visionmapping.service.emailsignin;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.UserTwoFactor;
import com.visionmapping.entity.enums.TwoFactorMethod;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.UserTwoFactorRepository;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.admin.SecurityAccessService;
import com.visionmapping.service.twofactor.TwoFactorProperties;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * V93 (FR-93-13, FR-93-17, FR-93-18, FR-93-20): the one server check of who may
 * sign in by email. Run before the email is sent and again when the link or
 * code is used (FR-93-14).
 */
@Component
@RequiredArgsConstructor
public class EmailSignInRules {

    /** Why an account may not sign in by email. */
    public enum Refusal {
        /** BR-93-1: switch 1 is off, for everyone, Admins included (D-93-8). */
        OFF,
        /** BR-93-2: switch 2 is off and the account is not an Admin. */
        ADMINS_ONLY,
        /** FR-93-20: a blocked or inactive account. */
        BLOCKED,
        /** FR-93-17 (D-93-4 A): a privileged role without an authenticator app. */
        PRIVILEGED_WITHOUT_APP,
        /** FR-93-18 (D-93-5 A): the second step is an email code, so the mailbox would count twice. */
        EMAIL_SECOND_STEP;

        /** FR-93-19: these accounts get an email that explains what to do, with no link and no code. */
        public boolean explained() {
            return this == PRIVILEGED_WITHOUT_APP || this == EMAIL_SECOND_STEP;
        }

        /** For the security log. */
        public String detail() {
            return name().toLowerCase(java.util.Locale.ROOT).replace('_', ' ');
        }
    }

    private final SecurityAccessService securityAccess;
    private final UserTwoFactorRepository twoFactorSettings;
    private final PermissionService permissions;
    private final TwoFactorProperties twoFactor;

    /** FR-93-13: {@code emailSignInAllowed(user)}. */
    @Transactional(readOnly = true)
    public boolean allowed(AppUser user) {
        return refusal(user).isEmpty();
    }

    /** Empty when the account may sign in by email now. */
    @Transactional(readOnly = true)
    public Optional<Refusal> refusal(AppUser user) {
        SecurityAccessService.Settings settings = securityAccess.settings();
        if (!settings.emailSignIn()) {
            return Optional.of(Refusal.OFF);
        }
        if (!user.hasRole(UserRole.ADMIN) && !settings.emailForUsers()) {
            return Optional.of(Refusal.ADMINS_ONLY);
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            return Optional.of(Refusal.BLOCKED);
        }
        Optional<TwoFactorMethod> second = twoFactorSettings.findById(user.getId())
                .filter(UserTwoFactor::isEnabled).map(UserTwoFactor::getMethod);
        if (second.isPresent() && second.get() == TwoFactorMethod.EMAIL) {
            return Optional.of(Refusal.EMAIL_SECOND_STEP);
        }
        // BO-93-3: with two-step sign-in switched off on the server the app would never be asked, so it does not count.
        boolean app = twoFactor.enabled() && second.isPresent() && second.get() == TwoFactorMethod.TOTP;
        if (!app && permissions.isPrivileged(user)) {
            return Optional.of(Refusal.PRIVILEGED_WITHOUT_APP);
        }
        return Optional.empty();
    }

    /** FR-93-16, FR-93-37: an authenticator app is set up and will be asked for after the email. */
    @Transactional(readOnly = true)
    public boolean hasAuthenticatorApp(AppUser user) {
        return twoFactor.enabled() && twoFactorSettings.findById(user.getId())
                .filter(UserTwoFactor::isEnabled).map(UserTwoFactor::getMethod)
                .filter(method -> method == TwoFactorMethod.TOTP).isPresent();
    }
}
