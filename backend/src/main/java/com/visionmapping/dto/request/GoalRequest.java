package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.WorkStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record GoalRequest(
        @NotNull Long dreamId,
        @NotBlank @Size(max = 220) String title,
        @Size(max = 3000) String description,
        @Size(max = 3000) String successCriteria,
        @NotNull Priority priority,
        // Optional, a single uppercase letter; ties allowed — see Dream.letterRank (FR-57).
        @Pattern(regexp = "^[A-Z]$", message = "Letter rank must be exactly one uppercase letter (A-Z).") String letterRank,
        LocalDate targetDate,
        @NotNull WorkStatus status,
        boolean moonshot,
        @Size(max = 3000) String moonshotVision,
        @NotNull ScheduleMode scheduleMode,
        // V66 (D-66-7): the goal's life area. Left out: on a new goal the dream's area, else kept; 0 clears.
        Long visionAreaId,
        // V72.1 (FR-72.1-34): optional; on or before targetDate (FR-72.1-36).
        LocalDate startDate
) {
    /** The request before V66, with the V66 fields left out. */
    public GoalRequest(Long dreamId, String title, String description, String successCriteria, Priority priority, String letterRank, LocalDate targetDate, WorkStatus status, boolean moonshot, String moonshotVision, ScheduleMode scheduleMode) {
        this(dreamId, title, description, successCriteria, priority, letterRank, targetDate, status, moonshot, moonshotVision, scheduleMode, null, null);
    }

    /** The request before V72.1, without a start date. */
    @SuppressWarnings("java:S107")
    public GoalRequest(Long dreamId, String title, String description, String successCriteria, Priority priority, String letterRank, LocalDate targetDate, WorkStatus status, boolean moonshot, String moonshotVision, ScheduleMode scheduleMode, Long visionAreaId) {
        this(dreamId, title, description, successCriteria, priority, letterRank, targetDate, status, moonshot, moonshotVision, scheduleMode, visionAreaId, null);
    }
}
