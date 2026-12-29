package com.visionmapping.dto.request;

import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * V134 (FR-134-22): the next action of a gap. Either a step or a task that is there already, or a new step from
 * {@code goalId}, {@code title} and {@code targetDate}.
 */
public record GapActionRequest(Long stepId, Long taskId, Long goalId, @Size(max = 220) String title, LocalDate targetDate) {
}
