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
        boolean progressCustom
) {
}
