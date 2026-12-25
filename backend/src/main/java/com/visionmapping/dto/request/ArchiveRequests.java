package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.service.support.ArchiveGroupMark;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V102: requests about records archived and restored together. */
public final class ArchiveRequests {

    /** More than any plan in use; a restore of more is done in parts. */
    public static final int MAX_RECORDS = 10_000;

    private ArchiveRequests() {
    }

    /** One record to restore. */
    public record Item(@NotNull ArchivedKind kind, @NotNull @Positive Long id) {
    }

    /**
     * Restores these records, and all of these groups ("Restore all").
     * {@code includeBelow} also brings back what is archived under the records.
     */
    public record Restore(@Nullable @Size(max = 1000) List<@Valid @NotNull Item> items,
                          @Nullable @Size(max = 1000) List<@NotNull @Pattern(regexp = ArchiveGroupMark.PATTERN) String> groups,
                          boolean includeBelow) {

        public Restore {
            items = Copies.list(items);
            groups = Copies.list(groups);
        }
    }

    /** A record a restore brought back, as its answer gave it. */
    public record Record(@NotNull ArchivedKind kind, @NotNull @Positive Long id,
                         @Nullable @Pattern(regexp = ArchiveGroupMark.PATTERN) String group,
                         @Nullable @Size(max = 1000) String reason) {
    }

    /** Undo of a restore (FR-102-27). */
    public record UndoRestore(@NotEmpty @Size(max = MAX_RECORDS) List<@Valid @NotNull Record> records) {

        public UndoRestore {
            records = Copies.list(records);
        }
    }
}
