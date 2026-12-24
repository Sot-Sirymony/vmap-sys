package com.visionmapping.service.passkey;

import com.visionmapping.entity.UserPasskey;
import com.visionmapping.exception.PasskeyException;
import com.webauthn4j.WebAuthnManager;
import com.webauthn4j.converter.CollectedClientDataConverter;
import com.webauthn4j.converter.exception.DataConversionException;
import com.webauthn4j.converter.util.ObjectConverter;
import com.webauthn4j.credential.CredentialRecordImpl;
import com.webauthn4j.data.AuthenticationData;
import com.webauthn4j.data.AuthenticationParameters;
import com.webauthn4j.data.AuthenticationRequest;
import com.webauthn4j.data.PublicKeyCredentialParameters;
import com.webauthn4j.data.PublicKeyCredentialType;
import com.webauthn4j.data.RegistrationData;
import com.webauthn4j.data.RegistrationParameters;
import com.webauthn4j.data.RegistrationRequest;
import com.webauthn4j.data.attestation.authenticator.AAGUID;
import com.webauthn4j.data.attestation.authenticator.AttestedCredentialData;
import com.webauthn4j.data.attestation.authenticator.AuthenticatorData;
import com.webauthn4j.data.attestation.authenticator.COSEKey;
import com.webauthn4j.data.attestation.statement.COSEAlgorithmIdentifier;
import com.webauthn4j.data.attestation.statement.NoneAttestationStatement;
import com.webauthn4j.data.client.Origin;
import com.webauthn4j.data.client.challenge.DefaultChallenge;
import com.webauthn4j.data.extension.authenticator.AuthenticationExtensionAuthenticatorOutput;
import com.webauthn4j.data.extension.authenticator.RegistrationExtensionAuthenticatorOutput;
import com.webauthn4j.server.ServerProperty;
import com.webauthn4j.verifier.exception.MaliciousCounterValueException;
import com.webauthn4j.verifier.exception.VerificationException;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V91 (FR-91-19, FR-91-27, FR-91-31): checks what a device sends, with the
 * WebAuthn4J engine that Spring Security's WebAuthn module is built on.
 *
 * <p>Every check asks for: the signature against the saved public key, the
 * one-time challenge VMS issued, a site address from {@code WEBAUTHN_ORIGINS},
 * the passkey address ({@code WEBAUTHN_RP_ID}), the person present and
 * <b>verified</b> by the device (finger, face or device PIN, L-2), the right
 * kind of answer (create or get), and, when signing in, a use counter that
 * never goes backwards (devices that always report 0 are accepted). Attestation
 * is "none" (NFR-91-03): VMS asks nothing about the hardware.
 */
@Component
public class PasskeyVerifier {

    /** ES256, EdDSA and RS256: what current phones, computers and security keys use. */
    static final List<PublicKeyCredentialParameters> ALGORITHMS = List.of(
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.ES256),
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.EdDSA),
            new PublicKeyCredentialParameters(PublicKeyCredentialType.PUBLIC_KEY, COSEAlgorithmIdentifier.RS256));

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private final WebAuthnSettings settings;
    private final ObjectConverter converter = new ObjectConverter();
    private final WebAuthnManager manager = WebAuthnManager.createNonStrictWebAuthnManager(converter);
    private final CollectedClientDataConverter clientDataConverter = new CollectedClientDataConverter(converter);

    public PasskeyVerifier(WebAuthnSettings settings) {
        this.settings = settings;
    }

    /** A new device's public key and flags, once its answer checked out. */
    public record NewDevice(String credentialId, String publicKey, long signCount, boolean uvInitialized,
                            boolean backupEligible, boolean backedUp, @Nullable String transports) {
    }

    /** What a sign-in answer reports, once it checked out. */
    public record Assertion(long signCount, boolean backedUp) {
    }

    /** The challenge inside the browser's client data, to find it in the database before anything else. */
    public byte[] challengeOf(byte[] clientDataJson) {
        try {
            var clientData = clientDataConverter.convert(clientDataJson);
            if (clientData == null || clientData.getChallenge() == null) {
                throw PasskeyException.invalid();
            }
            return clientData.getChallenge().getValue();
        } catch (DataConversionException | IllegalArgumentException | tools.jackson.core.JacksonException malformed) {
            throw PasskeyException.invalid();
        }
    }

    /** FR-91-19: a new device's answer ("webauthn.create"). */
    public NewDevice verifyRegistration(byte[] rawId, byte[] clientDataJson, byte[] attestationObject,
                                        @Nullable Set<String> transports, byte[] challenge) {
        try {
            RegistrationData data = manager.verify(new RegistrationRequest(attestationObject, clientDataJson, transports),
                    new RegistrationParameters(serverProperty(challenge), ALGORITHMS, true, true));
            AuthenticatorData<RegistrationExtensionAuthenticatorOutput> authData = data.getAttestationObject().getAuthenticatorData();
            AttestedCredentialData credential = authData.getAttestedCredentialData();
            // The id the browser reports must be the one the device signed.
            if (credential == null || !Arrays.equals(credential.getCredentialId(), rawId)) {
                throw PasskeyException.invalid();
            }
            byte[] coseKey = converter.getCborMapper().writeValueAsBytes(credential.getCOSEKey());
            String joined = transports == null || transports.isEmpty() ? null
                    : transports.stream().sorted().collect(Collectors.joining(","));
            return new NewDevice(encode(rawId), encode(coseKey), authData.getSignCount(), authData.isFlagUV(),
                    authData.isFlagBE(), authData.isFlagBS(), joined != null && joined.length() <= 200 ? joined : null);
        } catch (VerificationException | DataConversionException | IllegalArgumentException
                 | tools.jackson.core.JacksonException failed) {
            throw PasskeyException.invalid();
        }
    }

    /**
     * FR-91-27, FR-91-31: a sign-in answer ("webauthn.get") from a saved device.
     *
     * @throws PasskeyException SUSPECT if the use counter went backwards; INVALID for any other failure
     */
    public Assertion verifyAssertion(UserPasskey device, byte[] rawId, byte[] clientDataJson, byte[] authenticatorData,
                                     byte[] signature, byte[] challenge) {
        try {
            COSEKey coseKey = converter.getCborMapper().readValue(decode(device.getPublicKey()), COSEKey.class);
            var record = new CredentialRecordImpl(new NoneAttestationStatement(), device.isUvInitialized(),
                    device.isBackupEligible(), device.isBackedUp(), device.getSignCount(),
                    new AttestedCredentialData(AAGUID.ZERO, decode(device.getCredentialId()), coseKey), null, null, null, null);
            AuthenticationData data = manager.verify(
                    new AuthenticationRequest(rawId, authenticatorData, clientDataJson, signature),
                    new AuthenticationParameters(serverProperty(challenge), record, List.of(rawId), true, true));
            AuthenticatorData<AuthenticationExtensionAuthenticatorOutput> authData = data.getAuthenticatorData();
            return new Assertion(authData.getSignCount(), authData.isFlagBS());
        } catch (MaliciousCounterValueException copied) {
            throw PasskeyException.suspect();
        } catch (VerificationException | DataConversionException | IllegalArgumentException
                 | tools.jackson.core.JacksonException failed) {
            throw PasskeyException.invalid();
        }
    }

    private ServerProperty serverProperty(byte[] challenge) {
        Set<Origin> origins = settings.origins().stream().map(Origin::new).collect(Collectors.toSet());
        return ServerProperty.builder().origins(origins).rpId(settings.rpId()).challenge(new DefaultChallenge(challenge)).build();
    }

    public static String encode(byte[] bytes) {
        return ENCODER.encodeToString(bytes);
    }

    /** base64url (with or without padding); a malformed value is an invalid answer. */
    public static byte[] decode(@Nullable String text) {
        if (text == null || text.isBlank()) {
            throw PasskeyException.invalid();
        }
        try {
            return DECODER.decode(text.trim().replace('+', '-').replace('/', '_'));
        } catch (IllegalArgumentException malformed) {
            throw PasskeyException.invalid();
        }
    }
}
