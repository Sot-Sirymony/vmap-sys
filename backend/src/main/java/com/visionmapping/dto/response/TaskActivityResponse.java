package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * BRD 41 (TR-FR-12c): what happened to one task, for the record detail's
 * activity tabs. Progress entries come from the progress log, status changes
 * from the task's status history. Both lists are newest first.
 */
public record TaskActivityResponse(List<ProgressEntry> progress, List<StatusEntry> history) {

    public TaskActivityResponse {
        progress = Copies.list(progress);
        history = Copies.list(history);
    }

    /** One progress log row: the percentage before and after, and the note. */
    public record ProgressEntry(Long id, BigDecimal before, BigDecimal after, String note, Instant loggedAt) {
    }

    /** One status change. {@code fromStatus} is null for the first status. */
    public record StatusEntry(WorkStatus fromStatus, WorkStatus toStatus, Instant changedAt) {
    }
}
