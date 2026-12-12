package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ContactChannel;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** V44 (FR-23): one logged contact with its agreed points and their tasks. */
public record ContactLogResponse(Long id, Long partnerId, ContactChannel channel, LocalDate occurredOn, String summary,
        List<Point> points, Instant createdAt) {

    public ContactLogResponse {
        points = Copies.list(points);
    }

    /** An agreed point; the task fields are null when no task was made, or it was deleted. */
    public record Point(Long id, String text, LocalDate dueDate, Long taskId, String taskTitle, WorkStatus taskStatus) {
    }
}
