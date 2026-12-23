package com.visionmapping.service.push;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.visionmapping.entity.PushDevice;
import com.sun.net.httpserver.HttpServer;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.SecureRandom;
import java.security.Signature;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** V87 (D-87-7): our own push sender against the values published in RFC 8291 and RFC 8292. */
class WebPushCryptoTest {

    private static final String BROWSER_KEY = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String BROWSER_AUTH = "BTBZMqHH6r4Tts7J_aSIgg";
    private static final String OUR_PUBLIC = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    private static final String OUR_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-23T08:00:00Z"), ZoneOffset.UTC);

    /** RFC 8291, section 5. */
    @Test
    void theMessageIsTheOneInTheStandard() throws Exception {
        KeyPair oneTime = new KeyPair(WebPushCrypto.publicKey(b64(OUR_PUBLIC)), WebPushCrypto.privateKey(b64(OUR_PRIVATE)));

        byte[] sealed = WebPushCrypto.encrypt("When I grow up, I want to be a watermelon".getBytes(StandardCharsets.UTF_8),
                b64(BROWSER_KEY), b64(BROWSER_AUTH), oneTime, b64("DGv6ra1nlYgDCS1FRnbzlw"));

        assertThat(WebPushCrypto.toBase64(sealed)).isEqualTo("DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml"
                + "mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
    }

    /** RFC 8292, section 2.4: the form of signature we make is the one the standard shows. */
    @Test
    void theSignatureHasTheFormInTheStandard() throws Exception {
        String token = "eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3B1c2guZXhhbXBsZS5uZXQiLCJleHAiOjE0NTM1MjM3NjgsInN1YiI6Im1ha"
                + "Wx0bzpwdXNoQGV4YW1wbGUuY29tIn0.i3CYb7t4xfxCDquptFOepC9GAu_HLGkMlMuCGSK2rpiUfnK9ojFwDXb1JrErtmysazNjjvW2L9OkSSHzvoD1oA";
        assertThat(signed(token, "BA1Hxzyi1RUM1b5wjxsn7nGxAszw2u61m164i3MrAIxHF6YK5h4SDYic-dRuU_RCPCfA5aq9ojSwk5Y2EmClBPs")).isTrue();
    }

    @Test
    void theServerSignsForOnePushServiceAndTwelveHours() throws Exception {
        WebPushKeys keys = new WebPushKeys(OUR_PUBLIC, OUR_PRIVATE, "https://vms.example,https://other.example", CLOCK);
        String header = keys.authorization(URI.create("https://fcm.googleapis.com/fcm/send/secret-part"));
        String token = header.substring("vapid t=".length(), header.indexOf(", k="));

        assertThat(header).endsWith(", k=" + OUR_PUBLIC);
        assertThat(new String(b64(token.split("\\.")[1]), StandardCharsets.UTF_8)).isEqualTo("{\"aud\":\"https://fcm.googleapis.com\",\"exp\":"
                + CLOCK.instant().plusSeconds(12 * 3600).getEpochSecond() + ",\"sub\":\"https://vms.example\"}");
        assertThat(signed(token, OUR_PUBLIC)).isTrue();
    }

    /** AC-87-16: missing, broken or mixed-up keys turn notifications off and never stop the app. */
    @ParameterizedTest
    @CsvSource(value = {"'',''", OUR_PUBLIC + ",''", "'not a key'," + OUR_PRIVATE, BROWSER_KEY + "," + OUR_PRIVATE, OUR_PUBLIC + ",AAAA"})
    void withoutARightPairNotificationsAreOff(String publicKey, String privateKey) {
        WebPushKeys keys = new WebPushKeys(publicKey, privateKey, "https://vms.example", CLOCK);
        assertThat(keys.isConfigured()).isFalse();
        assertThat(keys.publicKey()).isEmpty();
        assertThat(new WebPushSender(keys, any -> true).send(device("https://fcm.googleapis.com/x"), new byte[1], "test"))
                .isEqualTo(WebPushSender.Result.FAILED);
    }

    @Test
    void aPointOutsideTheCurveIsRefused() {
        byte[] point = b64(BROWSER_KEY);
        point[64] ^= 1;
        assertThatThrownBy(() -> WebPushCrypto.publicKey(point)).isInstanceOf(GeneralSecurityException.class);
        assertThatThrownBy(() -> WebPushCrypto.publicKey(new byte[65])).isInstanceOf(GeneralSecurityException.class);
        assertThatThrownBy(() -> WebPushCrypto.publicKey(new byte[10])).isInstanceOf(GeneralSecurityException.class);
    }

    /** NFR-87-04: only the browsers' own push services. */
    @ParameterizedTest
    @ValueSource(strings = {"https://fcm.googleapis.com/fcm/send/a", "https://updates.push.services.mozilla.com/wpush/v2/a",
            "https://web.push.apple.com/a", "https://wns2-par02p.notify.windows.com/w/?token=a"})
    void knowsThePushServices(String address) {
        assertThat(PushServices.known(address)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://fcm.googleapis.com/a", "https://localhost/a", "https://169.254.169.254/latest", "https://fcm.googleapis.com:8080/a",
            "https://fcm.googleapis.com@evil.example/a", "https://evil.example/fcm.googleapis.com", "https://evilnotify.windows.com/a",
            "https://fcm.googleapis.com.evil.example/a", "file:///etc/passwd", "not an address", ""})
    void refusesEveryOtherAddress(String address) {
        assertThat(PushServices.known(address)).isFalse();
    }

    @ParameterizedTest
    @CsvSource({"201,SENT", "404,GONE", "410,GONE", "429,FAILED", "500,FAILED", "302,FAILED"})
    void tellsHowThePushServiceAnswered(int status, WebPushSender.Result expected) throws Exception {
        Map<String, String> headers = new ConcurrentHashMap<>();
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/", exchange -> {
            exchange.getRequestHeaders().forEach((name, values) -> headers.put(name.toLowerCase(java.util.Locale.ROOT), values.get(0)));
            exchange.getRequestBody().readAllBytes();
            exchange.getResponseHeaders().add("Location", "/again");
            exchange.sendResponseHeaders(status, -1);
            exchange.close();
        });
        server.start();
        try {
            WebPushSender sender = new WebPushSender(new WebPushKeys(OUR_PUBLIC, OUR_PRIVATE, "https://vms.example", CLOCK), any -> true);
            String address = "http://localhost:" + server.getAddress().getPort() + "/device";
            assertThat(sender.send(device(address), "{}".getBytes(StandardCharsets.UTF_8), "morning")).isEqualTo(expected);
            assertThat(headers).containsEntry("content-encoding", "aes128gcm").containsEntry("ttl", "21600").containsEntry("topic", "morning");
            assertThat(headers.get("authorization")).startsWith("vapid t=");
        } finally {
            server.stop(0);
        }
        // Nobody answers any more.
        assertThat(new WebPushSender(new WebPushKeys(OUR_PUBLIC, OUR_PRIVATE, "https://vms.example", CLOCK), any -> true)
                .send(device("http://localhost:" + server.getAddress().getPort() + "/device"), new byte[1], "morning")).isEqualTo(WebPushSender.Result.FAILED);
    }

    /** Two messages with the same words never look the same on the way. */
    @Test
    void everyMessageHasItsOwnKeyAndSalt() throws Exception {
        SecureRandom random = new SecureRandom();
        byte[] words = "2 tasks are due today".getBytes(StandardCharsets.UTF_8);
        assertThat(WebPushCrypto.encrypt(words, b64(BROWSER_KEY), b64(BROWSER_AUTH), random))
                .isNotEqualTo(WebPushCrypto.encrypt(words, b64(BROWSER_KEY), b64(BROWSER_AUTH), random));
    }

    private static PushDevice device(String address) {
        return PushDevice.builder().id(1L).endpoint(address).p256dh(BROWSER_KEY).auth(BROWSER_AUTH).label("Chrome on Android").build();
    }

    private static byte[] b64(String text) {
        return WebPushCrypto.fromBase64(text);
    }

    private static boolean signed(String token, String key) throws GeneralSecurityException {
        int dot = token.lastIndexOf('.');
        Signature check = Signature.getInstance("SHA256withECDSAinP1363Format");
        check.initVerify(WebPushCrypto.publicKey(b64(key)));
        check.update(token.substring(0, dot).getBytes(StandardCharsets.US_ASCII));
        return check.verify(b64(token.substring(dot + 1)));
    }
}
