package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.Priority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * V42 (FU-FR-03): a follow-up task or step for any source. {@code parentId} is
 * the obstacle when the source is a helper on an obstacle. {@code stepId}
 * places a task, {@code goalId} a step; an obstacle source may leave them out.
 */
public record FollowUpRequest(
        @NotNull FollowUpSourceType sourceType,
        @NotNull @Positive Long sourceId,
        @Positive Long parentId,
        @NotNull HelperActionRequest.Kind kind,
        @NotBlank @Size(max = 220) String title,
        @NotBlank @Size(max = 160) String owner,
        @NotNull Priority priority,
        @NotNull LocalDate date,
        @Positive Long stepId,
        @Positive Long goalId,
        // V44 (FR-03): "Task with steps": 2 to 10 checklist items for a task; null or empty for a single task.
        @Size(max = 10) List<@NotBlank @Size(max = 220) String> checklist,
        // V108 (FR-108-02): for a review, the line of its next actions this is made from.
        @Size(max = 500) String sourceText
) {

    public FollowUpRequest {
        checklist = com.visionmapping.util.Copies.list(checklist);
    }
}
