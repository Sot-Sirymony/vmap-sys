package com.visionmapping.util;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import tools.jackson.databind.ObjectMapper;

/**
 * A value the browser keeps and gives back, such as what an Undo needs: JSON
 * with an HMAC, so the server only takes back what it wrote itself. The purpose
 * keeps a text written for one use from being read for another.
 */
public final class SignedJson {

    private static final String ALGORITHM = "HmacSHA256";

    private final ObjectMapper objectMapper;
    private final SecretKeySpec key;

    public SignedJson(ObjectMapper objectMapper, String purpose, String secret) {
        this.objectMapper = objectMapper;
        this.key = new SecretKeySpec((purpose + secret).getBytes(StandardCharsets.UTF_8), ALGORITHM);
    }

    public String write(Object value) {
        byte[] body = objectMapper.writeValueAsBytes(value);
        Base64.Encoder encoder = Base64.getUrlEncoder().withoutPadding();
        return encoder.encodeToString(body) + "." + encoder.encodeToString(sign(body));
    }

    /** The value, or empty when the text was not written here. */
    public <T> Optional<T> read(String text, Class<T> type) {
        int dot = text.indexOf('.');
        if (dot < 0) {
            return Optional.empty();
        }
        byte[] body;
        byte[] signature;
        try {
            body = Base64.getUrlDecoder().decode(text.substring(0, dot));
            signature = Base64.getUrlDecoder().decode(text.substring(dot + 1));
        } catch (IllegalArgumentException invalid) {
            return Optional.empty();
        }
        if (!MessageDigest.isEqual(sign(body), signature)) {
            return Optional.empty();
        }
        return Optional.of(objectMapper.readValue(body, type));
    }

    private byte[] sign(byte[] body) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            return mac.doFinal(body);
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("HMAC is not available", exception);
        }
    }
}
