package com.visionmapping.service.passkey;

import com.visionmapping.dto.request.BiometricStepUpVerifyRequest;
import com.visionmapping.dto.request.PasskeyCredentialRequest;
import com.visionmapping.dto.response.PasskeyRequestOptionsResponse;
import com.visionmapping.dto.response.StepUpVerifyResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.UserPasskey;
import com.visionmapping.entity.WebAuthnChallenge.Purpose;
import com.visionmapping.exception.PasskeyException;
import com.visionmapping.repository.UserPasskeyRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.admin.SecurityAccessService;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import java.time.Clock;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V91 (BRD 91.0.0, FR-91-33 to FR-91-35): "Verify it's you" with a saved
 * fingerprint or face device instead of a code. The challenge is tied to the
 * person, this session and the one action; the device must be the person's
 * own. Not offered for an action that proves an address (FR-91-35), as a
 * finger cannot prove who owns a mailbox.
 */
@Service
@RequiredArgsConstructor
@Transactional(noRollbackFor = PasskeyException.class)
public class PasskeyStepUpService {

    private static final String TARGET = "passkey";

    private final UserPasskeyRepository passkeys;
    private final PasskeyChallengeService challenges;
    private final PasskeyVerifier verifier;
    private final WebAuthnSettings webAuthn;
    private final SecurityAccessService securityAccess;
    private final StepUpService stepUpService;
    private final RequestRateLimiter rateLimiter;
    private final SecurityEventService securityEvents;
    private final AccountNotices accountNotices;
    private final EntityLookup lookup;
    private final Clock clock;

    /** Whether this person may use a device for this action: allowed, has a device, and the action is not an address check. */
    @Transactional(readOnly = true)
    public boolean offered(AppUser user, StepUpAction action) {
        return !action.needsTarget() && securityAccess.biometricAllowed(user) && passkeys.countByUser_Id(user.getId()) > 0;
    }

    /** FR-91-33: step 1, for the person's own devices only. */
    public PasskeyRequestOptionsResponse options(StepUpAction action) {
        AppUser user = lookup.currentUser();
        requireOffered(user, action);
        rateLimiter.check(RequestRateLimiter.Action.STEP_UP_VERIFY, "user:" + user.getId());
        byte[] challenge = challenges.issue(Purpose.VERIFY, user.getId(), sessionId(), action.name());
        List<PasskeyRequestOptionsResponse.Descriptor> own = passkeys.findByUser_IdOrderByCreatedAtAsc(user.getId()).stream()
                .map(PasskeyRegistrationService::descriptor).toList();
        return new PasskeyRequestOptionsResponse(PasskeyVerifier.encode(challenge), webAuthn.rpId(),
                PasskeyRegistrationService.TIMEOUT_MS, "required", own);
    }

    /** FR-91-34: step 2. Gives the same proof a typed code gives. */
    public StepUpVerifyResponse verify(BiometricStepUpVerifyRequest request) {
        AppUser user = lookup.currentUser();
        StepUpAction action = request.action();
        requireOffered(user, action);
        rateLimiter.check(RequestRateLimiter.Action.STEP_UP_VERIFY, "user:" + user.getId());
        PasskeyCredentialRequest credential = request.credential();
        byte[] clientData = PasskeyVerifier.decode(credential.response().clientDataJSON());
        byte[] challenge = verifier.challengeOf(clientData);
        challenges.use(challenge, Purpose.VERIFY, user.getId(), sessionId(), action.name());
        byte[] rawId = PasskeyVerifier.decode(credential.rawId());
        UserPasskey device = passkeys.findWithUserByCredentialId(PasskeyVerifier.encode(rawId))
                .filter(found -> found.getUser().getId().equals(user.getId()))
                .orElseThrow(() -> {
                    securityEvents.record(SecurityEventType.STEP_UP_FAILED, SecurityOutcome.DENIED, TARGET, null,
                            action.name() + ": not the person's device");
                    return PasskeyException.unknownDevice();
                });
        PasskeyVerifier.Assertion assertion;
        try {
            assertion = verifier.verifyAssertion(device, rawId, clientData,
                    PasskeyVerifier.decode(credential.response().authenticatorData()),
                    PasskeyVerifier.decode(credential.response().signature()), challenge);
        } catch (PasskeyException refused) {
            if (PasskeyException.SUSPECT.equals(refused.getCode())) {
                securityEvents.record(SecurityEventType.BIOMETRIC_KEY_SUSPECT, SecurityOutcome.DENIED, TARGET, device.getId(),
                        action.name());
                accountNotices.changed(AccountNotice.Kind.BIOMETRIC_KEY_SUSPECT, user, null, device.getName());
            } else {
                securityEvents.record(SecurityEventType.STEP_UP_FAILED, SecurityOutcome.DENIED, TARGET, device.getId(),
                        action.name() + ": fingerprint or face check failed");
            }
            throw refused;
        }
        device.setSignCount(assertion.signCount());
        device.setBackedUp(assertion.backedUp());
        device.setLastUsedAt(clock.instant());
        return stepUpService.verifiedWithDevice(action);
    }

    private void requireOffered(AppUser user, StepUpAction action) {
        if (!offered(user, action)) {
            throw PasskeyException.notAllowed();
        }
    }

    private static Long sessionId() {
        Long sessionId = PasskeyRegistrationService.currentSessionId();
        if (sessionId == null) {
            throw PasskeyException.ended();
        }
        return sessionId;
    }
}
