package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * V38.10: a task or step to act on a partner or a message. A task needs the
 * {@code stepId} it goes on; a step needs the {@code goalId} it joins.
 * {@code date} is the task's due date or the step's target date.
 */
public record PlanActionRequest(
        @NotNull HelperActionRequest.Kind kind,
        @NotBlank @Size(max = 220) String title,
        @NotBlank @Size(max = 160) String owner,
        @NotNull Priority priority,
        @NotNull LocalDate date,
        Long stepId,
        Long goalId
) {
}
