package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * V38.9: a task or step to act on one helper of an obstacle. {@code date} is
 * the task's due date or the step's target date.
 */
public record HelperActionRequest(
        @NotNull Kind kind,
        @NotBlank @Size(max = 220) String title,
        @NotBlank @Size(max = 160) String owner,
        @NotNull Priority priority,
        @NotNull LocalDate date
) {

    /** What the action is. */
    public enum Kind { TASK, STEP }
}
