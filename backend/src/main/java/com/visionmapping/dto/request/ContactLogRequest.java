package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.ContactChannel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

/**
 * V44 (FR-20, FR-21, FR-22): a contact to log. Points with {@code makeTask}
 * become tasks on {@code stepId}, owned by {@code owner}. With
 * {@code moveToContacted}, a partner still To contact moves to Contacted.
 */
public record ContactLogRequest(
        @NotNull @Positive Long partnerId,
        @NotNull ContactChannel channel,
        @NotNull @PastOrPresent LocalDate occurredOn,
        @Size(max = 2000) String summary,
        @Size(max = 20) List<@Valid Point> points,
        @Positive Long stepId,
        @Size(max = 160) String owner,
        boolean moveToContacted
) {

    public ContactLogRequest {
        points = com.visionmapping.util.Copies.list(points);
    }

    /** One agreed point; a due date stated in it becomes the task's due date. */
    public record Point(@NotBlank @Size(max = 500) String text, LocalDate dueDate, boolean makeTask) {
    }
}
