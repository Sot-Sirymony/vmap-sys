package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record VisionStepResponse(
        Long id,
        String code,
        Long goalId,
        String title,
        String description,
        String owner,
        Integer sequenceNumber,
        boolean complex,
        Priority priority,
        LocalDate targetDate,
        WorkStatus status,
        BigDecimal progressPercent,
        boolean manualProgressOverride,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        String resources,
        // AI-FR-11: times this step was given a new date while overdue.
        int overdueReschedules,
        // V11 (PB-FR-12).
        BigDecimal estimatedHours,
        Long startsAfterStepId,
        // V17 BL-FR-18, BL-FR-21: the kind of gap, and what this "find help" step was created to cover.
        ObstacleType gapKind,
        Long coversStepId,
        String coversStepCode,
        Long coversObstacleId,
        Long createdPartnerId,
        // V29 AR-FR-06: why it was archived, or null.
        String archiveReason,
        // V38.13: true while the typed progress is used instead of the tasks' average.
        boolean progressCustom,
        // V66 (GS-FR-06, BR-07): the backup path, the sign to switch, the path in use, the planned week.
        String backupPath,
        String switchTrigger,
        String activePath,
        java.time.LocalDate plannedWeek,
        // V72.1 (FR-72.1-34): optional start date.
        LocalDate startDate,
        // V102.1 (FR-102.1-06, -07): its own setting, and what keeps it out of view (null when in view).
        boolean hidden,
        HiddenByResponse hiddenBy
) {
}
