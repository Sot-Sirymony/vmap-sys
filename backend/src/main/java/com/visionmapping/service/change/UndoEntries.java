package com.visionmapping.service.change;

import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.util.Copies;
import com.visionmapping.util.SignedJson;
import java.util.List;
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

    private static final String PURPOSE = "vms:record-change-undo:v1:";
    private static final String REFUSED = "This change can no longer be undone.";

    /** One record's change: the record itself first, then what changed with it. */
    public record Entry(Long userId, List<RecordState> states) {

        public Entry {
            states = Copies.list(states);
        }
    }

    private final SignedJson signed;

    public UndoEntries(ObjectMapper objectMapper, @Value("${app.security.jwt-secret}") String jwtSecret) {
        this.signed = new SignedJson(objectMapper, PURPOSE, jwtSecret);
    }

    public String write(Entry entry) {
        return signed.write(entry);
    }

    /** The entry, when its signature holds and it was written for this person. */
    public Entry read(String text, Long userId) {
        Entry entry = signed.read(text, Entry.class).orElseThrow(() -> new BusinessRuleException(REFUSED));
        if (!entry.userId().equals(userId) || entry.states().isEmpty()) {
            throw new BusinessRuleException(REFUSED);
        }
        return entry;
    }
}
