package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.util.Copies;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V102 (FR-102-04, FR-102-05, FR-102-27): what a restore brought back, what of
 * the same groups is still archived, and what Undo needs to archive exactly
 * the same records again.
 */
public record RestoreResultResponse(ArchivedCounts restored, ArchivedCounts stillArchived, List<String> openGroups,
                                    List<RestoredRecord> records) {

    public RestoreResultResponse {
        openGroups = Copies.list(openGroups);
        records = Copies.list(records);
    }

    /** One record that came back, with the group and the reason it had. */
    public record RestoredRecord(ArchivedKind kind, Long id, @Nullable String group, @Nullable String reason) {
    }
}
