package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.EnergyDemand;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * A task as the participant enters it. CLAUDE.md Core Business Rule 5: title,
 * owner, due date, priority and status are required.
 */
public record TaskItemRequest(
        @NotNull Long stepId,
        @NotBlank @Size(max = 220) String title,
        @Size(max = 3000) String description,
        @NotBlank @Size(max = 160) String owner,
        @NotNull Priority priority,
        // Optional, a single uppercase letter; ties allowed — see Dream.letterRank (FR-57).
        @Pattern(regexp = "^[A-Z]$", message = "Letter rank must be exactly one uppercase letter (A-Z).") String letterRank,
        LocalDate startDate,
        @NotNull LocalDate dueDate,
        @NotNull WorkStatus status,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal progressPercent,
        BigDecimal estimatedHours,
        BigDecimal actualHours,
        @Size(max = 2000) String blockerReason,
        @Size(max = 2000) String nextAction,
        // FR-34.1: optional; null is accepted and read as NEUTRAL (BR-27).
        EnergyDemand energyDemand,
        // V17 BL-FR-27: "What changed?" when the task leaves Blocked; saved as the progress-log note.
        @Size(max = 1000) String changeNote,
        // V68 GM-FR-02: null leaves the planned week as it is, blank clears it, a date plans the task for its week.
        @Pattern(regexp = "^(|\\d{4}-\\d{2}-\\d{2})$", message = "Choose a week.") String plannedWeek
) {

    /** The request with a change note and no planned week change, as before V68. */
    public TaskItemRequest(Long stepId, String title, String description, String owner, Priority priority, String letterRank,
            LocalDate startDate, LocalDate dueDate, WorkStatus status, BigDecimal progressPercent, BigDecimal estimatedHours,
            BigDecimal actualHours, String blockerReason, String nextAction, EnergyDemand energyDemand, String changeNote) {
        this(stepId, title, description, owner, priority, letterRank, startDate, dueDate, status, progressPercent,
                estimatedHours, actualHours, blockerReason, nextAction, energyDemand, changeNote, null);
    }

    /** The request without a change note, for callers that never leave Blocked with one. */
    public TaskItemRequest(Long stepId, String title, String description, String owner, Priority priority, String letterRank,
            LocalDate startDate, LocalDate dueDate, WorkStatus status, BigDecimal progressPercent, BigDecimal estimatedHours,
            BigDecimal actualHours, String blockerReason, String nextAction, EnergyDemand energyDemand) {
        this(stepId, title, description, owner, priority, letterRank, startDate, dueDate, status, progressPercent,
                estimatedHours, actualHours, blockerReason, nextAction, energyDemand, null, null);
    }
}
