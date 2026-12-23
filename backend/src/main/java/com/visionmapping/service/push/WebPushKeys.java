package com.visionmapping.service.push;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * V87 (NFR-87-05): this server's notification keys (VAPID, RFC 8292), from the
 * server settings. Missing or wrong keys never stop the app: the device part of
 * the reminder card is hidden and reminders go by email (AC-87-16).
 */
@Slf4j
@Component
public class WebPushKeys {

    private static final String HEADER = "{\"typ\":\"JWT\",\"alg\":\"ES256\"}";
    private static final Duration LIFE = Duration.ofHours(12);

    private final String publicKey;
    @Nullable
    private final ECPrivateKey privateKey;
    private final String contact;
    private final Clock clock;

    public WebPushKeys(@Value("${app.push.public-key:}") String publicKey, @Value("${app.push.private-key:}") String privateKey,
            @Value("${app.push.contact:}") String contact, Clock clock) {
        this.publicKey = publicKey.trim();
        this.privateKey = pair(this.publicKey, privateKey.trim());
        this.contact = contact.split(",")[0].trim();
        this.clock = clock;
    }

    public boolean isConfigured() {
        return privateKey != null;
    }

    /** What a browser needs to subscribe. It is public by design; empty when nothing is set up. */
    public String publicKey() {
        return isConfigured() ? publicKey : "";
    }

    /** The Authorization header for one push service. */
    String authorization(URI address) throws GeneralSecurityException {
        String claims = "{\"aud\":\"" + address.getScheme() + "://" + address.getHost() + "\",\"exp\":"
                + Instant.now(clock).plus(LIFE).getEpochSecond() + ",\"sub\":\"" + contact + "\"}";
        String body = part(HEADER) + "." + part(claims);
        return "vapid t=" + body + "." + WebPushCrypto.toBase64(sign(body, privateKey)) + ", k=" + publicKey;
    }

    private static String part(String json) {
        return WebPushCrypto.toBase64(json.getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] sign(String text, ECPrivateKey key) throws GeneralSecurityException {
        Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
        signature.initSign(key);
        signature.update(text.getBytes(StandardCharsets.US_ASCII));
        return signature.sign();
    }

    /** The private key, when both keys are set and belong together. */
    @Nullable
    private static ECPrivateKey pair(String publicText, String privateText) {
        if (publicText.isEmpty() || privateText.isEmpty()) {
            return null;
        }
        try {
            ECPrivateKey key = WebPushCrypto.privateKey(WebPushCrypto.fromBase64(privateText));
            Signature check = Signature.getInstance("SHA256withECDSAinP1363Format");
            check.initVerify(WebPushCrypto.publicKey(WebPushCrypto.fromBase64(publicText)));
            check.update("check".getBytes(StandardCharsets.US_ASCII));
            if (check.verify(sign("check", key))) {
                return key;
            }
            log.warn("The notification keys (VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY) do not belong together, so notifications are off.");
        } catch (GeneralSecurityException | IllegalArgumentException exception) {
            // The keys themselves are never written to the log.
            log.warn("The notification keys (VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY) could not be read, so notifications are off.");
        }
        return null;
    }
}
