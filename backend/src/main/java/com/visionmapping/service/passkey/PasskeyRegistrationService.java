package com.visionmapping.service.passkey;

import com.visionmapping.dto.request.BiometricDeviceAddRequest;
import com.visionmapping.dto.request.PasskeyCredentialRequest;
import com.visionmapping.dto.response.BiometricDevicesResponse;
import com.visionmapping.dto.response.PasskeyCreationOptionsResponse;
import com.visionmapping.dto.response.PasskeyRequestOptionsResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.UserPasskey;
import com.visionmapping.entity.WebAuthnChallenge.Purpose;
import com.visionmapping.exception.PasskeyException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.AuthSessionRepository;
import com.visionmapping.repository.UserPasskeyRepository;
import com.visionmapping.security.AppUserPrincipal;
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
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V91 (BRD 91.0.0, FR-91-17 to FR-91-23, BR-91-4): adding, naming and removing
 * the person's own fingerprint or face devices, from inside their account.
 *
 * <p>Adding needs biometric sign-in to be allowed for the person (checked at
 * both steps, FR-91-15), a fresh "Verify it's you" code (BIOMETRIC_SETTINGS),
 * and a device that verified the person. Renaming and removing work even when
 * an Admin has turned biometric sign-in off, so nobody is left with a device
 * they cannot remove (FR-91-17).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class PasskeyRegistrationService {

    /** FR-91-20. */
    public static final int MAX_DEVICES = 10;
    static final long TIMEOUT_MS = 300_000;
    static final String DEVICE_REMOVED_REASON = "biometric device removed";
    private static final String TARGET = "passkey";
    private static final int HANDLE_BYTES = 32;

    private final UserPasskeyRepository passkeys;
    private final AppUserRepository users;
    private final AuthSessionRepository sessions;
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
    private final SecureRandom random = new SecureRandom();

    /** FR-91-17, FR-91-21: the person's devices, and whether they may add one. */
    @Transactional(readOnly = true)
    public BiometricDevicesResponse list() {
        AppUser user = lookup.currentUser();
        Long currentPasskey = currentSessionPasskey();
        List<BiometricDevicesResponse.Device> devices = passkeys.findByUser_IdOrderByCreatedAtAsc(user.getId()).stream()
                .map(device -> new BiometricDevicesResponse.Device(device.getId(), device.getName(), device.getCreatedAt(),
                        device.getLastUsedAt(), device.isBackedUp(), device.getId().equals(currentPasskey)))
                .toList();
        return new BiometricDevicesResponse(securityAccess.biometricAllowed(user), MAX_DEVICES, devices);
    }

    /**
     * FR-91-18: step 1 of adding this device. Every refusal comes before the "Verify it's you" code is used.
     */
    public PasskeyCreationOptionsResponse options() {
        AppUser user = lookup.currentUser();
        requireAllowed(user);
        if (passkeys.countByUser_Id(user.getId()) >= MAX_DEVICES) {
            throw tooMany();
        }
        rateLimiter.check(RequestRateLimiter.Action.BIOMETRIC_ADD, String.valueOf(user.getId()));
        stepUpService.requireFromRequest(StepUpAction.BIOMETRIC_SETTINGS);
        String handle = handleOf(user);
        byte[] challenge = challenges.issue(Purpose.ADD, user.getId(), requiredSessionId(), null);
        List<PasskeyRequestOptionsResponse.Descriptor> exclude = passkeys.findByUser_IdOrderByCreatedAtAsc(user.getId())
                .stream().map(PasskeyRegistrationService::descriptor).toList();
        return new PasskeyCreationOptionsResponse(
                new PasskeyCreationOptionsResponse.RelyingParty(webAuthn.rpId(), webAuthn.rpName()),
                new PasskeyCreationOptionsResponse.User(handle, user.getEmail(), user.getFullName()),
                PasskeyVerifier.encode(challenge),
                PasskeyVerifier.ALGORITHMS.stream().map(algorithm -> new PasskeyCreationOptionsResponse.Algorithm(
                        "public-key", algorithm.getAlg().getValue())).toList(),
                TIMEOUT_MS, "none",
                new PasskeyCreationOptionsResponse.AuthenticatorSelection("required", true, "required"),
                exclude);
    }

    /** FR-91-19 to FR-91-22: step 2, the device's answer. Saved only if every check passes. */
    @Transactional(noRollbackFor = PasskeyException.class)
    public BiometricDevicesResponse add(BiometricDeviceAddRequest request) {
        AppUser user = lookup.currentUser();
        requireAllowed(user);
        PasskeyCredentialRequest credential = request.credential();
        String name = cleanName(request.name());
        byte[] clientData = PasskeyVerifier.decode(credential.response().clientDataJSON());
        byte[] attestation = PasskeyVerifier.decode(credential.response().attestationObject());
        byte[] rawId = PasskeyVerifier.decode(credential.rawId());
        byte[] challenge = verifier.challengeOf(clientData);
        challenges.use(challenge, Purpose.ADD, user.getId(), requiredSessionId(), null);
        Set<String> transports = credential.response().transports() == null ? null
                : new HashSet<>(credential.response().transports());
        PasskeyVerifier.NewDevice device;
        try {
            device = verifier.verifyRegistration(rawId, clientData, attestation, transports, challenge);
        } catch (PasskeyException refused) {
            securityEvents.record(SecurityEventType.BIOMETRIC_DEVICE_ADDED, SecurityOutcome.DENIED, TARGET, null, refused.getCode());
            throw refused;
        }
        if (passkeys.existsByCredentialId(device.credentialId())) {
            throw PasskeyException.conflict("This device is already saved.");
        }
        if (passkeys.countByUser_Id(user.getId()) >= MAX_DEVICES) {
            throw tooMany();
        }
        UserPasskey saved = passkeys.save(UserPasskey.builder()
                .user(user)
                .credentialId(device.credentialId())
                .publicKey(device.publicKey())
                .signCount(device.signCount())
                .uvInitialized(device.uvInitialized())
                .backupEligible(device.backupEligible())
                .backedUp(device.backedUp())
                .transports(device.transports())
                .name(name)
                .build());
        securityEvents.record(SecurityEventType.BIOMETRIC_DEVICE_ADDED, SecurityOutcome.SUCCESS, TARGET, saved.getId(), null);
        accountNotices.changed(AccountNotice.Kind.BIOMETRIC_DEVICE_ADDED, user, null, name);
        return list();
    }

    /** FR-91-21: a new name; no code needed. */
    public BiometricDevicesResponse rename(Long id, String name) {
        AppUser user = lookup.currentUser();
        UserPasskey device = own(user, id);
        device.setName(cleanName(name));
        return list();
    }

    /**
     * FR-91-21, FR-91-22: removes a device after "Verify it's you", and ends the sessions it opened except this one.
     */
    public BiometricDevicesResponse remove(Long id) {
        AppUser user = lookup.currentUser();
        UserPasskey device = own(user, id);
        stepUpService.requireFromRequest(StepUpAction.BIOMETRIC_SETTINGS);
        String name = device.getName();
        sessions.revokeByPasskey(device.getId(), currentSessionId(), DEVICE_REMOVED_REASON, clock.instant());
        passkeys.delete(device);
        passkeys.flush();
        securityEvents.record(SecurityEventType.BIOMETRIC_DEVICE_REMOVED, SecurityOutcome.SUCCESS, TARGET, id, null);
        accountNotices.changed(AccountNotice.Kind.BIOMETRIC_DEVICE_REMOVED, user, null, name);
        return list();
    }

    private void requireAllowed(AppUser user) {
        if (!securityAccess.biometricAllowed(user)) {
            throw PasskeyException.notAllowed();
        }
    }

    private UserPasskey own(AppUser user, Long id) {
        // Another person's device is "not found", as any record would be.
        return passkeys.findByIdAndUser_Id(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("That device is not saved in your account."));
    }

    /** The account id given to devices: random, made once (V175: app_users.passkey_handle). */
    private String handleOf(AppUser user) {
        if (user.getPasskeyHandle() == null) {
            byte[] bytes = new byte[HANDLE_BYTES];
            random.nextBytes(bytes);
            user.setPasskeyHandle(PasskeyVerifier.encode(bytes));
            users.save(user);
        }
        return user.getPasskeyHandle();
    }

    static PasskeyRequestOptionsResponse.Descriptor descriptor(UserPasskey device) {
        List<String> transports = device.getTransports() == null ? List.of()
                : Arrays.stream(device.getTransports().split(",")).filter(text -> !text.isBlank()).toList();
        return new PasskeyRequestOptionsResponse.Descriptor("public-key", device.getCredentialId(), transports);
    }

    static String cleanName(String name) {
        String trimmed = name == null ? "" : name.strip().replaceAll("\\s+", " ");
        if (trimmed.isEmpty() || trimmed.length() > 60) {
            throw new com.visionmapping.exception.BusinessRuleException("Give the device a name of 1 to 60 characters.");
        }
        return trimmed;
    }

    private static PasskeyException tooMany() {
        return PasskeyException.conflict("You can save up to 10 devices. Remove one first.");
    }

    @Nullable
    private Long currentSessionPasskey() {
        Long sessionId = currentSessionId();
        return sessionId == null ? null : sessions.findById(sessionId).map(session -> session.getPasskeyId()).orElse(null);
    }

    private Long requiredSessionId() {
        Long sessionId = currentSessionId();
        if (sessionId == null) {
            throw PasskeyException.ended();
        }
        return sessionId;
    }

    /** The session making the request; null outside a signed-in request. */
    @Nullable
    static Long currentSessionId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof AppUserPrincipal principal
                ? principal.getSessionId() : null;
    }
}
