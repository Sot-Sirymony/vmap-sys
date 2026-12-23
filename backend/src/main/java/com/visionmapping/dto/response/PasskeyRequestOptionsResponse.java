package com.visionmapping.dto.response;

import java.util.List;

/**
 * V91 (FR-91-25, FR-91-33): what the browser needs to sign in or verify with a
 * passkey, in the shape of {@code PublicKeyCredentialRequestOptionsJSON}. For
 * signing in, {@code allowCredentials} is empty: the device offers its saved
 * accounts, so no email address is needed. Binary fields are base64url.
 */
public record PasskeyRequestOptionsResponse(
        String challenge,
        String rpId,
        long timeout,
        String userVerification,
        List<Descriptor> allowCredentials) {

    public PasskeyRequestOptionsResponse {
        allowCredentials = com.visionmapping.util.Copies.list(allowCredentials);
    }

    public record Descriptor(String type, String id, List<String> transports) {

        public Descriptor {
            transports = com.visionmapping.util.Copies.list(transports);
        }
    }
}
