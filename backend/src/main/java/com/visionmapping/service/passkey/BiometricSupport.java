package com.visionmapping.service.passkey;

import com.visionmapping.dto.response.SecurityAccessResponse;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.repository.UserPasskeyRepository;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V91 (FR-91-05, FR-91-11): what the Security access page needs to know about
 * biometric sign-in: whether this server is set up for it, and how many people
 * and devices use it. Kept apart so the settings service gains one collaborator.
 */
@Component
@RequiredArgsConstructor
public class BiometricSupport {

    private final WebAuthnSettings webAuthn;
    private final UserPasskeyRepository passkeys;
    private final com.visionmapping.repository.SecuritySettingsRepository settings;

    /** FR-91-11: the passkey address is set and valid. */
    public boolean available() {
        return webAuthn.available();
    }

    /** FR-91-05: people with a device, devices, and open biometric sessions (every role, D-91-8). */
    public SecurityAccessResponse.BiometricUsage usage(Instant now) {
        return new SecurityAccessResponse.BiometricUsage(passkeys.countPeople(UserStatus.ACTIVE),
                passkeys.countDevices(UserStatus.ACTIVE), passkeys.countOpenSessions(SignInOrigin.BIOMETRIC, now),
                settings.countOpenSessions(SignInOrigin.BIOMETRIC, com.visionmapping.entity.enums.UserRole.ADMIN.name(), now));
    }
}
