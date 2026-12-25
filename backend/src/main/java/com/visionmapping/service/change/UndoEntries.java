package com.visionmapping.service.change;

import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.util.Copies;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.List;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/**
 * V103 (FR-103-06, "Server, safety"): the Undo of a change is kept by the
 * browser, not in the database. It is signed, so the server only puts back
 * values it wrote itself, and only for the person it wrote them for.
 */
@Component
public class UndoEntries {

    private static final String ALGORITHM = "HmacSHA256";
    private static final String PURPOSE = "vms:record-change-undo:v1:";
    private static final String REFUSED = "This change can no longer be undone.";

    /** One record's change: the record itself first, then what changed with it. */
    public record Entry(Long userId, List<RecordState> states) {

        public Entry {
            states = Copies.list(states);
        }
    }

    private final ObjectMapper objectMapper;
    private final SecretKeySpec key;

    public UndoEntries(ObjectMapper objectMapper, @Value("${app.security.jwt-secret}") String jwtSecret) {
        this.objectMapper = objectMapper;
        this.key = new SecretKeySpec((PURPOSE + jwtSecret).getBytes(StandardCharsets.UTF_8), ALGORITHM);
    }

    public String write(Entry entry) {
        byte[] body = objectMapper.writeValueAsBytes(entry);
        Base64.Encoder encoder = Base64.getUrlEncoder().withoutPadding();
        return encoder.encodeToString(body) + "." + encoder.encodeToString(sign(body));
    }

    /** The entry, when its signature holds and it was written for this person. */
    public Entry read(String text, Long userId) {
        int dot = text.indexOf('.');
        if (dot < 0) {
            throw new BusinessRuleException(REFUSED);
        }
        byte[] body;
        byte[] signature;
        try {
            body = Base64.getUrlDecoder().decode(text.substring(0, dot));
            signature = Base64.getUrlDecoder().decode(text.substring(dot + 1));
        } catch (IllegalArgumentException invalid) {
            throw new BusinessRuleException(REFUSED);
        }
        if (!MessageDigest.isEqual(sign(body), signature)) {
            throw new BusinessRuleException(REFUSED);
        }
        Entry entry = objectMapper.readValue(body, Entry.class);
        if (!entry.userId().equals(userId) || entry.states().isEmpty()) {
            throw new BusinessRuleException(REFUSED);
        }
        return entry;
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
