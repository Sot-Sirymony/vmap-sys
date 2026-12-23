package com.visionmapping.service.passkey;

import com.visionmapping.dto.request.BiometricSignInRequest;
import com.visionmapping.dto.request.PasskeyCredentialRequest;
import com.visionmapping.dto.response.AuthResponse;
import com.visionmapping.dto.response.PasskeyRequestOptionsResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.UserPasskey;
import com.visionmapping.entity.WebAuthnChallenge.Purpose;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.exception.AccountBlockedException;
import com.visionmapping.exception.PasskeyException;
import com.visionmapping.repository.UserPasskeyRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.AuthService;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.admin.SecurityAccessService;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.support.RequestRateLimiter;
import java.time.Clock;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V91 (BRD 91.0.0, FR-91-25 to FR-91-31): signing in with a fingerprint or face device.
 *
 * <p>The order matters. The one-time challenge is used up first (it cannot be
 * tried twice), then the device is looked up and its answer checked. Only
 * after a correct signature does VMS say anything about the account (blocked,
 * or biometric sign-in not allowed for this person, FR-91-30), so a stranger
 * learns nothing. No two-step code is asked (D-91-4 A), and a failed attempt
 * never counts towards the password lock: it is limited per network instead.
 */
@Service
@RequiredArgsConstructor
@Transactional(noRollbackFor = {PasskeyException.class, AccountBlockedException.class})
public class PasskeySignInService {

    private static final String TARGET = "passkey";

    private final UserPasskeyRepository passkeys;
    private final PasskeyChallengeService challenges;
    private final PasskeyVerifier verifier;
    private final WebAuthnSettings webAuthn;
    private final SecurityAccessService securityAccess;
    private final AuthSessionService authSessionService;
    private final RequestRateLimiter rateLimiter;
    private final SecurityEventService securityEvents;
    private final AccountNotices accountNotices;
    private final Clock clock;

    /** FR-91-25: step 1. No email address: the device offers the accounts it holds. */
    public PasskeyRequestOptionsResponse options(String clientIp) {
        rateLimiter.check(RequestRateLimiter.Action.BIOMETRIC_SIGN_IN, clientIp);
        if (securityAccess.biometricMode() == SecurityAccessService.BiometricMode.OFF) {
            throw PasskeyException.notAllowed();
        }
        byte[] challenge = challenges.issue(Purpose.SIGN_IN, null, null, null);
        return new PasskeyRequestOptionsResponse(PasskeyVerifier.encode(challenge), webAuthn.rpId(),
                PasskeyRegistrationService.TIMEOUT_MS, "required", List.of());
    }

    /** FR-91-27: step 2, the device's answer. Opens a session marked BIOMETRIC only if every check passes. */
    public AuthResponse verify(BiometricSignInRequest request, String clientIp) {
        rateLimiter.check(RequestRateLimiter.Action.BIOMETRIC_SIGN_IN, clientIp);
        PasskeyCredentialRequest credential = request.credential();
        byte[] clientData = PasskeyVerifier.decode(credential.response().clientDataJSON());
        byte[] challenge = verifier.challengeOf(clientData);
        challenges.use(challenge, Purpose.SIGN_IN, null, null, null);

        byte[] rawId = PasskeyVerifier.decode(credential.rawId());
        UserPasskey device = passkeys.findWithUserByCredentialId(PasskeyVerifier.encode(rawId)).orElse(null);
        if (device == null) {
            securityEvents.record(SecurityEventType.BIOMETRIC_SIGN_IN_FAILED, SecurityOutcome.DENIED, TARGET, null,
                    "unknown device");
            throw PasskeyException.unknownDevice();
        }
        AppUser user = device.getUser();
        PasskeyVerifier.Assertion assertion;
        try {
            assertion = verifier.verifyAssertion(device, rawId, clientData,
                    PasskeyVerifier.decode(credential.response().authenticatorData()),
                    PasskeyVerifier.decode(credential.response().signature()), challenge);
        } catch (PasskeyException refused) {
            if (PasskeyException.SUSPECT.equals(refused.getCode())) {
                // FR-91-31: a counter that went backwards may mean a copied key.
                securityEvents.recordFor(user.getId(), SecurityEventType.BIOMETRIC_KEY_SUSPECT, SecurityOutcome.DENIED,
                        "device " + device.getId());
                accountNotices.changed(AccountNotice.Kind.BIOMETRIC_KEY_SUSPECT, user, null, device.getName());
            } else {
                securityEvents.recordFor(user.getId(), SecurityEventType.BIOMETRIC_SIGN_IN_FAILED, SecurityOutcome.DENIED,
                        "check failed");
            }
            throw refused;
        }
        String userHandle = credential.response().userHandle();
        if (userHandle != null && !userHandle.isBlank()
                && !PasskeyVerifier.encode(PasskeyVerifier.decode(userHandle)).equals(user.getPasskeyHandle())) {
            securityEvents.recordFor(user.getId(), SecurityEventType.BIOMETRIC_SIGN_IN_FAILED, SecurityOutcome.DENIED,
                    "account mismatch");
            throw PasskeyException.invalid();
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            securityEvents.recordFor(user.getId(), SecurityEventType.BIOMETRIC_SIGN_IN_FAILED, SecurityOutcome.DENIED,
                    "account blocked");
            throw new AccountBlockedException();
        }
        if (!securityAccess.biometricAllowed(user)) {
            securityEvents.recordFor(user.getId(), SecurityEventType.BIOMETRIC_SIGN_IN_FAILED, SecurityOutcome.DENIED,
                    "biometric sign-in off");
            throw PasskeyException.notAllowed();
        }
        device.setSignCount(assertion.signCount());
        device.setBackedUp(assertion.backedUp());
        device.setLastUsedAt(clock.instant());
        securityEvents.recordFor(user.getId(), SecurityEventType.BIOMETRIC_SIGN_IN_SUCCEEDED, SecurityOutcome.SUCCESS,
                request.remember() ? "remember me" : "this tab only");
        return AuthService.response(authSessionService.open(user, request.remember(), SignInOrigin.BIOMETRIC, device.getId()));
    }
}
