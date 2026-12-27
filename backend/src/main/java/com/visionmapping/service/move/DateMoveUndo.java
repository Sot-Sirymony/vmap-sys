package com.visionmapping.service.move;

import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.util.Copies;
import com.visionmapping.util.SignedJson;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/** V112 (FR-112-15): the Undo of a move, kept and signed by the server and held by the browser. */
@Component
public class DateMoveUndo {

    private static final String PURPOSE = "vms:date-move-undo:v1:";
    private static final String REFUSED = "This change can no longer be undone.";

    /** One record's dates before and after, and whether the move counted as a delay of a late step. */
    public record Entry(MoveKind kind, Long id, @Nullable LocalDate fromStart, @Nullable LocalDate toStart,
                        @Nullable LocalDate fromEnd, @Nullable LocalDate toEnd, boolean delayed) {
    }

    public record Entries(Long userId, List<Entry> entries) {

        public Entries {
            entries = Copies.list(entries);
        }
    }

    private final SignedJson signed;

    public DateMoveUndo(ObjectMapper objectMapper, @Value("${app.security.jwt-secret}") String jwtSecret) {
        this.signed = new SignedJson(objectMapper, PURPOSE, jwtSecret);
    }

    public String write(Long userId, List<Entry> entries) {
        return signed.write(new Entries(userId, entries));
    }

    public List<Entry> read(String token, Long userId) {
        Entries read = signed.read(token, Entries.class).orElseThrow(() -> new BusinessRuleException(REFUSED));
        if (!read.userId().equals(userId)) {
            throw new BusinessRuleException(REFUSED);
        }
        return read.entries();
    }
}
