package com.visionmapping.service.push;

import com.visionmapping.entity.PushDevice;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.function.Predicate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/** V87 (D-87-7, RFC 8030): hands one encrypted message to a browser's push service. */
@Slf4j
@Component
public class WebPushSender {

    /** GONE means the browser no longer has this address, so the device can be removed (FR-87-23). */
    public enum Result {
        SENT, GONE, FAILED
    }

    private static final Duration TIMEOUT = Duration.ofSeconds(10);
    /** A phone that was off gets the reminder within the same part of the day, or not at all. */
    private static final Duration KEPT_FOR = Duration.ofHours(6);

    private final WebPushKeys keys;
    private final Predicate<String> known;
    private final SecureRandom random = new SecureRandom();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).followRedirects(HttpClient.Redirect.NEVER).build();

    @Autowired
    public WebPushSender(WebPushKeys keys) {
        this(keys, PushServices::known);
    }

    /** With another rule for addresses, so a test can use a server on this machine. */
    WebPushSender(WebPushKeys keys, Predicate<String> known) {
        this.keys = keys;
        this.known = known;
    }

    public Result send(PushDevice device, byte[] message, String topic) {
        // Checked again here: the rule may have changed since the device was saved.
        if (!keys.isConfigured() || !known.test(device.getEndpoint())) {
            return Result.FAILED;
        }
        try {
            URI address = URI.create(device.getEndpoint());
            byte[] body = WebPushCrypto.encrypt(message, WebPushCrypto.fromBase64(device.getP256dh()),
                    WebPushCrypto.fromBase64(device.getAuth()), random);
            HttpRequest request = HttpRequest.newBuilder(address).timeout(TIMEOUT)
                    .header("Authorization", keys.authorization(address))
                    .header("Content-Type", "application/octet-stream")
                    .header("Content-Encoding", "aes128gcm")
                    .header("TTL", String.valueOf(KEPT_FOR.toSeconds()))
                    .header("Urgency", "normal")
                    .header("Topic", topic)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body)).build();
            return result(address, http.send(request, HttpResponse.BodyHandlers.discarding()).statusCode());
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return Result.FAILED;
        } catch (IOException | GeneralSecurityException | IllegalArgumentException exception) {
            // The address is a secret of the device, so only the kind of problem is written down.
            log.warn("A notification for device {} could not be sent: {}", device.getId(), exception.getClass().getSimpleName());
            return Result.FAILED;
        }
    }

    private static Result result(URI address, int status) {
        if (status >= 200 && status < 300) {
            return Result.SENT;
        }
        if (status == 404 || status == 410) {
            return Result.GONE;
        }
        log.warn("The push service {} answered {}", address.getHost(), status);
        return Result.FAILED;
    }
}
