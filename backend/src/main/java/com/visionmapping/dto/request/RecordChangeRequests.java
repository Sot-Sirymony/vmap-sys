package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.RecordField;
import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V103: changing named fields of one or many records, and undoing it. */
public final class RecordChangeRequests {

    /** FR-103-05: the most records one request may change. */
    public static final int MAX_RECORDS = 100;

    private RecordChangeRequests() {
    }

    /**
     * One field of one record. {@code from} is the value the person saw and
     * {@code to} the new one: a status, priority or severity by name, a date as
     * yyyy-MM-dd, and null or blank for no date.
     */
    public record FieldChange(@NotNull RecordKind kind, @NotNull @Positive Long id, @NotNull RecordField field,
                         @Nullable @Size(max = 40) String from, @Nullable @Size(max = 40) String to) {
    }

    /**
     * {@code blockerReason} is saved on a task that moves to Blocked and has no
     * reason yet; {@code changeNote} answers "What changed?"; {@code confirmed}
     * completes a goal whose steps are still open; {@code rootCause} is saved on
     * an obstacle that moves to Resolved without one.
     */
    public record RecordChangeBatch(@NotEmpty @Size(max = MAX_RECORDS) List<@Valid @NotNull FieldChange> changes,
                        @Nullable @Size(max = 2000) String blockerReason, @Nullable @Size(max = 2000) String changeNote,
                        boolean confirmed, @Nullable @Size(max = 2000) String rootCause) {

        public RecordChangeBatch {
            changes = Copies.list(changes);
        }
    }

    /** The {@code undo} texts of an earlier answer, unchanged. */
    public record RecordUndo(@NotEmpty @Size(max = MAX_RECORDS) List<@NotNull @Size(max = 8000) String> entries) {

        public RecordUndo {
            entries = Copies.list(entries);
        }
    }
}
