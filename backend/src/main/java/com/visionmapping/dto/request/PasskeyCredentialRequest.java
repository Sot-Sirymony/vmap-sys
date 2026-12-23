package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V91 (BRD 91.0.0): a device's answer to a WebAuthn request, as the browser's
 * {@code PublicKeyCredential.toJSON()} gives it. Every binary field is base64url.
 * Never logged.
 *
 * @param id    the credential id, base64url
 * @param rawId the same id; checked against the one the device signed
 * @param type  always "public-key"
 */
public record PasskeyCredentialRequest(
        @NotBlank @Size(max = 1400) String id,
        @NotBlank @Size(max = 1400) String rawId,
        @NotBlank @Pattern(regexp = "public-key") String type,
        @NotNull @Valid Response response) {

    /**
     * @param clientDataJSON    the browser's client data
     * @param attestationObject when adding a device
     * @param authenticatorData when signing in or verifying
     * @param signature         when signing in or verifying
     * @param userHandle        when signing in: the account id the device holds
     * @param transports        when adding a device: how the browser reaches it (usb, internal, hybrid...)
     */
    public record Response(
            @NotBlank @Size(max = 4000) String clientDataJSON,
            @Nullable @Size(max = 16000) String attestationObject,
            @Nullable @Size(max = 4000) String authenticatorData,
            @Nullable @Size(max = 2000) String signature,
            @Nullable @Size(max = 200) String userHandle,
            @Nullable @Size(max = 10) List<@Size(max = 20) String> transports) {

        public Response {
            transports = transports == null ? null : com.visionmapping.util.Copies.list(transports);
        }
    }
}
