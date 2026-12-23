package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * V91 (FR-91-25 to FR-91-29): signing in with a fingerprint or face device.
 *
 * @param credential the device's answer
 * @param remember   "Keep me signed in", as for a password (FR-91-29)
 */
public record BiometricSignInRequest(@NotNull @Valid PasskeyCredentialRequest credential, boolean remember) {
}
