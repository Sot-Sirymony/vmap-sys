package com.visionmapping.service.passkey;

import com.webauthn4j.converter.util.ObjectConverter;
import com.webauthn4j.data.attestation.authenticator.EC2COSEKey;
import com.webauthn4j.data.attestation.statement.COSEAlgorithmIdentifier;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * V91 tests: a software passkey, like Chrome's virtual authenticator. It makes
 * real WebAuthn answers (attestation "none", ES256 signatures), so the server's
 * checks run exactly as they do for a phone. Each field can be bent to test a
 * failure: another origin or RP ID, the person not verified, a counter going
 * backwards, a wrong kind of answer.
 */
public final class TestAuthenticator {

    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final byte UP = 0x01;
    private static final byte UV = 0x04;
    private static final byte BE = 0x08;
    private static final byte BS = 0x10;
    private static final byte AT = 0x40;

    private final KeyPair keyPair;
    private final byte[] credentialId = new byte[16];
    public String origin = "http://localhost:5173";
    public String rpId = "localhost";
    public boolean userVerified = true;
    public boolean backedUp;
    /** 0 means the device does not count, which is normal (FR-91-31). */
    public long counter;
    public long counterStep = 1;
    public byte[] userHandle;

    public TestAuthenticator() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
            generator.initialize(new ECGenParameterSpec("secp256r1"));
            keyPair = generator.generateKeyPair();
        } catch (java.security.GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
        new SecureRandom().nextBytes(credentialId);
    }

    public String credentialId() {
        return B64.encodeToString(credentialId);
    }

    /** The answer to navigator.credentials.create(), as PublicKeyCredential.toJSON() gives it. */
    public Map<String, Object> register(String challenge) {
        byte[] clientData = clientData("webauthn.create", challenge);
        byte[] authData = authenticatorData(true);
        Map<String, Object> attestation = new LinkedHashMap<>();
        attestation.put("fmt", "none");
        attestation.put("attStmt", Map.of());
        attestation.put("authData", authData);
        byte[] attestationObject = new ObjectConverter().getCborMapper().writeValueAsBytes(attestation);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("clientDataJSON", B64.encodeToString(clientData));
        response.put("attestationObject", B64.encodeToString(attestationObject));
        response.put("transports", List.of("internal", "hybrid"));
        return credential(response);
    }

    /** The answer to navigator.credentials.get(). */
    public Map<String, Object> assert_(String challenge) {
        return assertion("webauthn.get", challenge);
    }

    /** An answer of the given type, for testing the wrong kind of answer. */
    public Map<String, Object> assertion(String type, String challenge) {
        counter += counterStep;
        byte[] clientData = clientData(type, challenge);
        byte[] authData = authenticatorData(false);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("clientDataJSON", B64.encodeToString(clientData));
        response.put("authenticatorData", B64.encodeToString(authData));
        response.put("signature", B64.encodeToString(sign(authData, clientData)));
        if (userHandle != null) {
            response.put("userHandle", B64.encodeToString(userHandle));
        }
        return credential(response);
    }

    private Map<String, Object> credential(Map<String, Object> response) {
        Map<String, Object> credential = new LinkedHashMap<>();
        credential.put("id", credentialId());
        credential.put("rawId", credentialId());
        credential.put("type", "public-key");
        credential.put("response", response);
        return credential;
    }

    private byte[] clientData(String type, String challenge) {
        return ("{\"type\":\"" + type + "\",\"challenge\":\"" + challenge + "\",\"origin\":\"" + origin
                + "\",\"crossOrigin\":false}").getBytes(StandardCharsets.UTF_8);
    }

    private byte[] authenticatorData(boolean withCredential) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            out.write(MessageDigest.getInstance("SHA-256").digest(rpId.getBytes(StandardCharsets.UTF_8)));
            byte flags = (byte) (UP | (userVerified ? UV : 0) | (backedUp ? BE | BS : 0) | (withCredential ? AT : 0));
            out.write(flags);
            out.write(ByteBuffer.allocate(4).putInt((int) counter).array());
            if (withCredential) {
                out.write(new byte[16]);
                out.write(ByteBuffer.allocate(2).putShort((short) credentialId.length).array());
                out.write(credentialId);
                EC2COSEKey key = EC2COSEKey.create((ECPublicKey) keyPair.getPublic(), COSEAlgorithmIdentifier.ES256);
                out.write(new ObjectConverter().getCborMapper().writeValueAsBytes(key));
            }
            return out.toByteArray();
        } catch (java.io.IOException | java.security.GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private byte[] sign(byte[] authData, byte[] clientData) {
        try {
            Signature signature = Signature.getInstance("SHA256withECDSA");
            signature.initSign(keyPair.getPrivate());
            signature.update(authData);
            signature.update(MessageDigest.getInstance("SHA-256").digest(clientData));
            return signature.sign();
        } catch (java.security.GeneralSecurityException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
