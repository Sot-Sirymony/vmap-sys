package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.WorkStatus;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * A task status change from the board, the status menu or the Vision Map.
 * V17 BL-FR-27: {@code changeNote} answers "What changed, or what will you do
 * differently?" when the task leaves Blocked; it is optional and saved as the
 * note of that change's progress-log entry.
 * V122 (FR-122-21): {@code progressPercent} sets the progress in the same save;
 * without it the progress stays as it is. A Completed task is always at 100%.
 */
public record TaskStatusUpdateRequest(
        @NotNull WorkStatus status,
        boolean manualOverride,
        @Size(max = 1000) String changeNote,
        @DecimalMin("0.0") @DecimalMax("100.0") BigDecimal progressPercent
) {
}
