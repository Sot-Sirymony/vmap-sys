package com.visionmapping.dto.response;

import java.util.List;

/**
 * V91 (FR-91-18, FR-91-19, NFR-91-03): what the browser needs to make a new
 * passkey, in the shape of {@code PublicKeyCredentialCreationOptionsJSON}.
 * The device must verify the person ({@code userVerification: required}) and
 * keep the passkey (resident key), and VMS asks nothing about the hardware
 * ({@code attestation: none}). Binary fields are base64url.
 */
public record PasskeyCreationOptionsResponse(
        RelyingParty rp,
        User user,
        String challenge,
        List<Algorithm> pubKeyCredParams,
        long timeout,
        String attestation,
        AuthenticatorSelection authenticatorSelection,
        List<PasskeyRequestOptionsResponse.Descriptor> excludeCredentials) {

    public PasskeyCreationOptionsResponse {
        pubKeyCredParams = com.visionmapping.util.Copies.list(pubKeyCredParams);
        excludeCredentials = com.visionmapping.util.Copies.list(excludeCredentials);
    }

    public record RelyingParty(String id, String name) {
    }

    /** id is the random passkey handle, never the email or the real id; name is the email the device shows. */
    public record User(String id, String name, String displayName) {
    }

    public record Algorithm(String type, long alg) {
    }

    public record AuthenticatorSelection(String residentKey, boolean requireResidentKey, String userVerification) {
    }
}
