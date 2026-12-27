package com.visionmapping.service.admin;

import com.visionmapping.dto.request.SecurityAccessUpdateRequest;
import com.visionmapping.dto.response.OfferedSignInMethodsResponse;
import com.visionmapping.dto.response.SecurityAccessResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.SecuritySettings;
import com.visionmapping.entity.enums.IdentityProvider;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.entity.enums.TwoFactorScope;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.SignInMethodOffException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.SecuritySettingsRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.oauth.GoogleOAuthSettings;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import java.time.Clock;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V24 (BRD 24.0.0): the sign-in methods an Admin allows for everyone else.
 *
 * <p>Read on every sign-in from the database (one row by key), so a change made
 * on any server applies at once (SA-NFR-01). Admins are never affected by the
 * method switches (D-24-5); only Admins change them (D-24-2, gated on
 * "Manage roles", which no other role can hold).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class SecurityAccessService {

    private static final String NOT_ALLOWED = "Only an admin can see or change sign-in methods.";
    private static final String ADMIN = UserRole.ADMIN.name();
    /** Fits auth_sessions.revoked_reason (40). */
    static final String SESSION_ENDED_REASON = "sign-in method turned off";

    private final SecuritySettingsRepository repository;
    private final PermissionService permissions;
    private final EntityLookup lookup;
    private final GoogleOAuthSettings googleSettings;
    private final StepUpService stepUpService;
    private final AuthSessionRepository sessions;
    private final SecurityEventService securityEvents;
    private final RequestRateLimiter rateLimiter;
    private final com.visionmapping.service.twofactor.TwoFactorRequirementService twoFactorRequirement;
    private final Clock clock;
    private final com.visionmapping.service.passkey.BiometricSupport biometric;
    private final com.visionmapping.service.emailsignin.EmailSignInSwitches emailSwitches;

    /** V114 (FR-114-21): the real life of a reset link, for Forgot password; the same setting as PasswordResetService. */
    @Value("${app.password-reset.ttl-minutes:30}")
    private long passwordResetMinutes = 30;

    /** The current settings; a missing row (never expected after V92) means today's defaults. */
    @Transactional(readOnly = true)
    public Settings settings() {
        return repository.findById(SecuritySettings.SINGLE_ROW_ID)
                .map(row -> new Settings(row.isPasswordSignIn(), row.isGoogleSignIn(), row.getTwoFactorScope(),
                        row.isEmailSignIn(), row.isEmailForUsers()))
                .orElse(Settings.DEFAULTS);
    }

    /**
     * May this account sign in with this method? Admins always may with a password or Google (D-24-5); biometric
     * sign-in has its own rule (V91 FR-91-14, D-91-8) and email sign-in its own two switches (V93 FR-93-13). The
     * safety rules of email sign-in are in EmailSignInRules.
     */
    @Transactional(readOnly = true)
    public boolean allows(AppUser user, SignInOrigin method) {
        if (method == SignInOrigin.BIOMETRIC) {
            return biometricAllowed(user);
        }
        return settings().allows(method, user.hasRole(UserRole.ADMIN));
    }

    /**
     * V91 (FR-91-14, BR-91-1, BR-91-2): switch 1 on and (an Admin, or switch 2 on), on a server set up for it.
     * Read from the database each time, with the person's current role (FR-91-16).
     */
    @Transactional(readOnly = true)
    public boolean biometricAllowed(AppUser user) {
        BiometricMode mode = biometricMode();
        return mode == BiometricMode.EVERYONE || mode == BiometricMode.ADMINS && user.hasRole(UserRole.ADMIN);
    }

    /** V91 (FR-91-04, FR-91-25, FR-91-26): who may use biometric sign-in now. */
    @Transactional(readOnly = true)
    public BiometricMode biometricMode() {
        SecuritySettings row = repository.findById(SecuritySettings.SINGLE_ROW_ID).orElse(null);
        if (row == null || !row.isBiometricSignIn() || !biometric.available()) {
            return BiometricMode.OFF;
        }
        return row.isBiometricForUsers() ? BiometricMode.EVERYONE : BiometricMode.ADMINS;
    }

    /** SA-FR-10, SA-FR-12: refuses a method that is off for this account (never for Admins, D-24-5). */
    @Transactional(readOnly = true)
    public void requireAllowed(AppUser user, SignInOrigin method) {
        if (!allows(user, method)) {
            throw new SignInMethodOffException(offMessage(method, false));
        }
    }

    /** V93 (FR-93-12): the refusal of each method at sign-in, by name. */
    static String offMessage(SignInOrigin method) {
        return offMessage(method, false);
    }

    /** SA-FR-11, SA-FR-12: a new account is never an Admin, so only the setting counts. */
    @Transactional(readOnly = true)
    public void requireSignUpAllowed(SignInOrigin method) {
        if (!settings().allows(method)) {
            throw new SignInMethodOffException(offMessage(method, true));
        }
    }

    /** V91 (FR-91-13): each method by name, never "otherwise password". */
    static String offMessage(SignInOrigin method, boolean signUp) {
        return switch (method) {
            case PASSWORD -> signUp ? SignInMethodOffException.PASSWORD_SIGN_UP_OFF : SignInMethodOffException.PASSWORD_OFF;
            case GOOGLE -> SignInMethodOffException.GOOGLE_OFF;
            case BIOMETRIC -> SignInMethodOffException.BIOMETRIC_OFF;
            case EMAIL -> SignInMethodOffException.EMAIL_OFF;
        };
    }

    /**
     * SA-FR-05 to SA-FR-08. Every refusal comes before the step-up check, so a
     * refused change does not use the code (as in V23).
     */
    public SecurityAccessResponse update(SecurityAccessUpdateRequest request) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, NOT_ALLOWED);
        rateLimiter.check(RequestRateLimiter.Action.USER_ADMIN, String.valueOf(actor.getId()));
        SecuritySettings row = row();
        boolean password = request.passwordSignIn();
        boolean google = request.googleSignIn();
        TwoFactorScope scope = request.twoFactorScope() == null ? row.getTwoFactorScope()
                : TwoFactorScope.valueOf(request.twoFactorScope());
        boolean passwordTurnedOff = row.isPasswordSignIn() && !password;
        boolean googleTurnedOff = row.isGoogleSignIn() && !google;
        // V91: a missing field keeps the switch as it is, so an older open page cannot turn it off by accident.
        boolean bio = request.biometricSignIn() == null ? row.isBiometricSignIn() : request.biometricSignIn();
        boolean bioUsers = request.biometricForUsers() == null ? row.isBiometricForUsers() : request.biometricForUsers();
        boolean bioChanged = bio != row.isBiometricSignIn() || bioUsers != row.isBiometricForUsers();
        // V93 (BRD V93.0.0): a missing email switch keeps its value.
        boolean email = request.emailSignIn() == null ? row.isEmailSignIn() : request.emailSignIn();
        boolean emailForUsers = request.emailForUsers() == null ? row.isEmailForUsers() : request.emailForUsers();
        boolean emailChanged = email != row.isEmailSignIn() || emailForUsers != row.isEmailForUsers();

        if (password == row.isPasswordSignIn() && google == row.isGoogleSignIn() && scope == row.getTwoFactorScope()
                && !bioChanged && !emailChanged) {
            throw new BusinessRuleException("Nothing to change.");
        }
        // V91 (FR-91-11): switch 1 cannot be turned on before the passkey address is set on this server.
        if (bio && !row.isBiometricSignIn() && !biometric.available()) {
            throw new StateConflictException("Biometric sign-in is not set up on this server (WEBAUTHN_RP_ID and "
                    + "WEBAUTHN_ORIGINS), so it cannot be turned on.");
        }
        // V93 (FR-93-07): email sign-in needs a working mail server.
        if (email && !row.isEmailSignIn() && !emailSwitches.mailAvailable()) {
            throw new StateConflictException("Email is not set up on this server, so email sign-in cannot be turned on.");
        }
        boolean scopeChanged = scope != row.getTwoFactorScope();
        if (scopeChanged && scope == TwoFactorScope.EVERYONE && !twoFactorRequirement.available()) {
            throw new StateConflictException("Two-step sign-in is turned off on this server, so it cannot be required for everyone.");
        }
        guardNobodyIsStranded(password, google, passwordTurnedOff, googleTurnedOff);
        stepUpService.requireFromRequest(StepUpAction.ADMIN_SECURITY_ACCESS);

        String before = describe(row.isPasswordSignIn(), row.isGoogleSignIn(), row.getTwoFactorScope());
        String bioBefore = describeBiometric(row.isBiometricSignIn(), row.isBiometricForUsers());
        boolean bioTurnedOff = row.isBiometricSignIn() && !bio;
        boolean bioUsersTurnedOff = bio && row.isBiometricForUsers() && !bioUsers;
        row.setBiometricSignIn(bio);
        row.setBiometricForUsers(bioUsers);
        row.setPasswordSignIn(password);
        row.setGoogleSignIn(google);
        row.setTwoFactorScope(scope);
        String emailBefore = describeEmail(row.isEmailSignIn(), row.isEmailForUsers());
        boolean emailTurnedOff = row.isEmailSignIn() && !email;
        boolean emailUsersTurnedOff = email && row.isEmailSignIn() && row.isEmailForUsers() && !emailForUsers;
        row.setEmailSignIn(email);
        row.setEmailForUsers(emailForUsers);
        row.setUpdatedBy(actor);
        repository.saveAndFlush(row);

        int ended = 0;
        if (passwordTurnedOff) {
            ended += sessions.revokeBySignInMethod(SignInOrigin.PASSWORD, ADMIN, SESSION_ENDED_REASON, clock.instant());
        }
        if (googleTurnedOff) {
            ended += sessions.revokeBySignInMethod(SignInOrigin.GOOGLE, ADMIN, SESSION_ENDED_REASON, clock.instant());
        }
        // V91 (FR-91-09, D-91-8 A): switch 1 off ends every biometric session, Admins' too, except this one;
        // switch 2 off ends those of people who are not Admins. Saved devices are kept (D-91-5 A).
        if (bioTurnedOff) {
            ended += sessions.revokeBySignInMethodForEveryone(SignInOrigin.BIOMETRIC, currentSessionId(),
                    SESSION_ENDED_REASON, clock.instant());
        } else if (bioUsersTurnedOff) {
            ended += sessions.revokeBySignInMethod(SignInOrigin.BIOMETRIC, ADMIN, SESSION_ENDED_REASON, clock.instant());
        }
        String bioText = bioChanged ? "; biometric " + bioBefore + " -> " + describeBiometric(bio, bioUsers) : "";
        // V93 (FR-93-09): unused links and codes stop working, and email sessions end (not the one making the change).
        if (emailTurnedOff || emailUsersTurnedOff) {
            ended += emailSwitches.switchedOff(emailTurnedOff, currentSessionId());
        }
        String emailChange = emailChanged ? "; " + emailBefore + " -> " + describeEmail(email, emailForUsers) : "";
        // SA-FR-14, D-24-4: set-up dates given (EVERYONE) or cleared (PRIVILEGED).
        String dates = scopeChanged ? "; " + twoFactorRequirement.scopeChanged(scope)
                + (scope == TwoFactorScope.EVERYONE ? " set-up dates given" : " set-up dates cleared") : "";
        securityEvents.record(SecurityEventType.SECURITY_ACCESS_CHANGED, SecurityOutcome.SUCCESS, "security-settings", null,
                before + " -> " + describe(password, google, scope) + bioText + emailChange + "; " + ended + " sessions ended" + dates
                        + "; reason: " + request.reason().trim());
        return view();
    }

    /** SA-FR-06, D-24-6. */
    private void guardNobodyIsStranded(boolean password, boolean google, boolean passwordTurnedOff, boolean googleTurnedOff) {
        if (!password && !google) {
            throw new BusinessRuleException("At least one sign-in method must stay on.");
        }
        if (!password && !googleAvailable()) {
            throw new StateConflictException("Google sign-in is not set up on this server, so password sign-in must stay on.");
        }
        if (passwordTurnedOff) {
            long stranded = repository.countPasswordOnly(UserStatus.ACTIVE, ADMIN, IdentityProvider.GOOGLE);
            if (stranded > 0) {
                throw new StateConflictException(people(stranded) + " only sign in with a password. Each must link Google "
                        + "from their Account page before password sign-in can be turned off.");
            }
        }
        if (googleTurnedOff) {
            long stranded = repository.countProviderOnly(UserStatus.ACTIVE, ADMIN, IdentityProvider.GOOGLE);
            if (stranded > 0) {
                throw new StateConflictException(people(stranded) + " only sign in with Google. Send each a password reset "
                        + "from the Users page before Google sign-in can be turned off.");
            }
        }
    }

    private static String people(long count) {
        return count == 1 ? "1 person can" : count + " people can";
    }

    private static String describe(boolean password, boolean google, TwoFactorScope scope) {
        return "password " + (password ? "on" : "off") + ", Google " + (google ? "on" : "off") + ", two-step " + scope;
    }

    /** V91: switch 1 and switch 2, for the security log. */
    private static String describeBiometric(boolean on, boolean forUsers) {
        return !on ? "off" : forUsers ? "everyone" : "admins only";
    }

    /** V93 (FR-93-08): the email switches, for the log line. */
    private static String describeEmail(boolean email, boolean forUsers) {
        if (!email) {
            return "email sign-in off" + (forUsers ? " (other users on)" : "");
        }
        return forUsers ? "email sign-in on for everyone" : "email sign-in on for admins only";
    }

    /** V91, V93 (FR-93-09): the session making the change, which stays open. */
    @Nullable
    private static Long currentSessionId() {
        var authentication = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        return authentication != null
                && authentication.getPrincipal() instanceof com.visionmapping.security.AppUserPrincipal principal
                ? principal.getSessionId() : null;
    }

    private SecuritySettings row() {
        return repository.findById(SecuritySettings.SINGLE_ROW_ID)
                .orElseThrow(() -> new IllegalStateException("security_settings has no row; run migration V92"));
    }

    /** SA-FR-03: public, for the sign-in pages. */
    @Transactional(readOnly = true)
    public OfferedSignInMethodsResponse publicMethods() {
        Settings current = settings();
        return new OfferedSignInMethodsResponse(current.passwordSignIn(), current.googleSignIn() && googleAvailable(),
                biometricMode().name(), emailSwitches.offered(current.emailSignIn(), current.emailForUsers()),
                passwordResetMinutes);
    }

    /** SA-FR-02: Admins, and read-only for roles with "View security log". */
    @Transactional(readOnly = true)
    public SecurityAccessResponse view() {
        AppUser actor = permissions.requireAny(lookup.currentUser(), NOT_ALLOWED, Permission.MANAGE_ROLES,
                Permission.VIEW_SECURITY_LOG);
        SecuritySettings row = row();
        UserStatus active = UserStatus.ACTIVE;
        IdentityProvider google = IdentityProvider.GOOGLE;
        var password = new SecurityAccessResponse.MethodUsage(
                repository.countWithPassword(active, ADMIN),
                repository.countPasswordOnly(active, ADMIN, google),
                repository.countOpenSessions(SignInOrigin.PASSWORD, ADMIN, clock.instant()));
        var googleUsage = new SecurityAccessResponse.MethodUsage(
                repository.countLinked(active, ADMIN, google),
                repository.countProviderOnly(active, ADMIN, google),
                repository.countOpenSessions(SignInOrigin.GOOGLE, ADMIN, clock.instant()));
        return new SecurityAccessResponse(row.isPasswordSignIn(), row.isGoogleSignIn(), row.getTwoFactorScope().name(),
                googleAvailable(), permissions.has(actor, Permission.MANAGE_ROLES), row.getUpdatedAt(),
                row.getUpdatedBy() == null ? null : row.getUpdatedBy().getFullName(), password, googleUsage,
                row.isBiometricSignIn(), row.isBiometricForUsers(), biometric.available(), biometric.usage(clock.instant()),
                row.isEmailSignIn(), row.isEmailForUsers(), emailSwitches.mailAvailable(), emailSwitches.usage());
    }

    /** GA-FR-02, D-14-5: Google needs its settings and working step-up mail (as GoogleSignInService.enabled()). */
    boolean googleAvailable() {
        return googleSettings.enabled() && stepUpService.active();
    }

    /** The three settings (SA-FR-01), and V93's two email switches (FR-93-01, FR-93-02). */
    public record Settings(boolean passwordSignIn, boolean googleSignIn, TwoFactorScope twoFactorScope,
                           boolean emailSignIn, boolean emailForUsers) {

        static final Settings DEFAULTS = new Settings(true, true, TwoFactorScope.PRIVILEGED);

        /** The V24 settings, with both email switches off. */
        public Settings(boolean passwordSignIn, boolean googleSignIn, TwoFactorScope twoFactorScope) {
            this(passwordSignIn, googleSignIn, twoFactorScope, false, false);
        }

        /** For an account that is not an Admin. */
        public boolean allows(SignInOrigin method) {
            return allows(method, false);
        }

        /**
         * V93 (FR-93-12, G-93-4): every method is checked by its own name, so a new method cannot follow the
         * password switch by mistake; the switch has no default branch, and a new SignInOrigin does not compile
         * until it has a rule here.
         */
        public boolean allows(SignInOrigin method, boolean admin) {
            return switch (method) {
                case PASSWORD -> admin || passwordSignIn;
                case GOOGLE -> admin || googleSignIn;
                // V91: never a way to sign up or a setting on its own; see biometricAllowed(user).
                case BIOMETRIC -> false;
                case EMAIL -> emailSignIn && (admin || emailForUsers);
            };
        }
    }

    /** V91 (FR-91-04): who may use biometric sign-in now. */
    public enum BiometricMode { OFF, ADMINS, EVERYONE }
}
