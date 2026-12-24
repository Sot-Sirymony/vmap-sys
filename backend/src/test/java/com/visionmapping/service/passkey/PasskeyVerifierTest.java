package com.visionmapping.service.passkey;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.visionmapping.entity.UserPasskey;
import com.visionmapping.exception.PasskeyException;
import java.security.SecureRandom;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** V91 (FR-91-19, FR-91-27, FR-91-31, AC-91-13): every check of a device's answer, and each way it can fail. */
class PasskeyVerifierTest {

    private final PasskeyVerifier verifier = new PasskeyVerifier(new WebAuthnSettings("localhost", "http://localhost:5173", "VMS"));
    private TestAuthenticator device;
    private byte[] challenge;

    @BeforeEach
    void setUp() {
        device = new TestAuthenticator();
        challenge = new byte[32];
        new SecureRandom().nextBytes(challenge);
    }

    @Test
    void aGoodNewDeviceIsAcceptedAndOnlyItsPublicKeyIsKept() {
        PasskeyVerifier.NewDevice saved = register(device.register(b64(challenge)));
        assertThat(saved.credentialId()).isEqualTo(device.credentialId());
        assertThat(saved.publicKey()).isNotBlank();
        assertThat(saved.uvInitialized()).isTrue();
        assertThat(saved.transports()).isEqualTo("hybrid,internal");
        assertThat(verifier.challengeOf(clientData(device.register(b64(challenge))))).isEqualTo(challenge);
    }

    @Test
    void aNewDeviceIsRefusedForAnotherSiteAnotherAddressAnUnverifiedPersonOrAnotherChallenge() {
        device.origin = "https://evil.example";
        assertInvalid(() -> register(device.register(b64(challenge))));
        device.origin = "http://localhost:5173";
        device.rpId = "example.org";
        assertInvalid(() -> register(device.register(b64(challenge))));
        device.rpId = "localhost";
        device.userVerified = false;
        assertInvalid(() -> register(device.register(b64(challenge))));
        device.userVerified = true;
        byte[] other = challenge.clone();
        other[0] ^= 1;
        Map<String, Object> answer = device.register(b64(other));
        assertInvalid(() -> register(answer));
    }

    @Test
    void aNewDeviceIsRefusedWhenTheReportedIdIsNotTheSignedOneOrTheAnswerIsMalformed() {
        Map<String, Object> answer = device.register(b64(challenge));
        assertInvalid(() -> verifier.verifyRegistration(new byte[16], clientData(answer), part(answer, "attestationObject"),
                null, challenge));
        assertInvalid(() -> verifier.verifyRegistration(PasskeyVerifier.decode(device.credentialId()), clientData(answer),
                new byte[] {1, 2, 3}, Set.of(), challenge));
        assertInvalid(() -> verifier.challengeOf("not json".getBytes()));
        assertInvalid(() -> PasskeyVerifier.decode("***"));
        assertInvalid(() -> PasskeyVerifier.decode(" "));
        assertInvalid(() -> PasskeyVerifier.decode(null));
    }

    @Test
    void aSignInFromASavedDeviceIsAcceptedAndItsCounterMovesOn() {
        UserPasskey saved = saved(register(device.register(b64(challenge))));
        PasskeyVerifier.Assertion first = signIn(saved, device.assert_(b64(challenge)));
        assertThat(first.signCount()).isEqualTo(1);
        saved.setSignCount(first.signCount());
        assertThat(signIn(saved, device.assert_(b64(challenge))).signCount()).isEqualTo(2);
    }

    @Test
    void aCounterGoingBackwardsIsSuspectButADeviceThatNeverCountsIsNormal() {
        UserPasskey saved = saved(register(device.register(b64(challenge))));
        saved.setSignCount(5);
        assertThatThrownBy(() -> signIn(saved, device.assert_(b64(challenge))))
                .isInstanceOfSatisfying(PasskeyException.class, refused -> assertThat(refused.getCode()).isEqualTo(PasskeyException.SUSPECT));

        TestAuthenticator noCounter = new TestAuthenticator();
        noCounter.counterStep = 0;
        UserPasskey zero = saved(register(noCounter.register(b64(challenge))));
        assertThat(signIn(zero, noCounter.assert_(b64(challenge))).signCount()).isZero();
        assertThat(signIn(zero, noCounter.assert_(b64(challenge))).signCount()).isZero();
    }

    @Test
    void aSignInIsRefusedForAnAlteredSignatureAnotherKeyAWrongKindOfAnswerOrAnUnverifiedPerson() {
        UserPasskey saved = saved(register(device.register(b64(challenge))));
        Map<String, Object> answer = device.assert_(b64(challenge));
        byte[] signature = part(answer, "signature");
        signature[signature.length - 1] ^= 1;
        assertInvalid(() -> verifier.verifyAssertion(saved, PasskeyVerifier.decode(device.credentialId()), clientData(answer),
                part(answer, "authenticatorData"), signature, challenge));

        TestAuthenticator stranger = new TestAuthenticator();
        assertInvalid(() -> signIn(saved, stranger.assert_(b64(challenge))));

        assertInvalid(() -> signIn(saved, device.assertion("webauthn.create", b64(challenge))));

        device.userVerified = false;
        assertInvalid(() -> signIn(saved, device.assert_(b64(challenge))));
        device.userVerified = true;
        device.origin = "https://evil.example";
        assertInvalid(() -> signIn(saved, device.assert_(b64(challenge))));
    }

    private PasskeyVerifier.NewDevice register(Map<String, Object> answer) {
        return verifier.verifyRegistration(PasskeyVerifier.decode((String) answer.get("rawId")), clientData(answer),
                part(answer, "attestationObject"), Set.of("internal", "hybrid"), challenge);
    }

    private PasskeyVerifier.Assertion signIn(UserPasskey saved, Map<String, Object> answer) {
        return verifier.verifyAssertion(saved, PasskeyVerifier.decode((String) answer.get("rawId")), clientData(answer),
                part(answer, "authenticatorData"), part(answer, "signature"), challenge);
    }

    private static UserPasskey saved(PasskeyVerifier.NewDevice device) {
        return UserPasskey.builder().credentialId(device.credentialId()).publicKey(device.publicKey())
                .signCount(device.signCount()).uvInitialized(device.uvInitialized()).backupEligible(device.backupEligible())
                .backedUp(device.backedUp()).name("Phone").build();
    }

    @SuppressWarnings("unchecked")
    private static byte[] part(Map<String, Object> answer, String name) {
        return PasskeyVerifier.decode((String) ((Map<String, Object>) answer.get("response")).get(name));
    }

    private static byte[] clientData(Map<String, Object> answer) {
        return part(answer, "clientDataJSON");
    }

    private static String b64(byte[] bytes) {
        return PasskeyVerifier.encode(bytes);
    }

    private static void assertInvalid(org.assertj.core.api.ThrowableAssert.ThrowingCallable call) {
        assertThatThrownBy(call).isInstanceOfSatisfying(PasskeyException.class,
                refused -> assertThat(refused.getCode()).isEqualTo(PasskeyException.INVALID));
    }
}
