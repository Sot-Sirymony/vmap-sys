package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.WorkStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Builder;

@Builder
public record GoalResponse(
        Long id,
        String code,
        Long dreamId,
        String title,
        String description,
        String successCriteria,
        Priority priority,
        String letterRank,
        LocalDate targetDate,
        WorkStatus status,
        BigDecimal progressPercent,
        boolean manualProgressOverride,
        // V38.13: true while the typed progress is used instead of the steps' average.
        boolean progressCustom,
        boolean moonshot,
        String moonshotVision,
        ScheduleMode scheduleMode,
        // FR-51: computed, never persisted — true only when scheduleMode is
        // TOP_DOWN_FIXED and this goal's targetDate is earlier than its
        // latest active step's targetDate.
        boolean scheduleOverrun,
        String scheduleOverrunDetail,
        Integer sortOrder,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        // V29 AR-FR-06: why it was archived, or null.
        String archiveReason,
        // V66 (D-66-7): the goal's own life area, or null.
        Long visionAreaId,
        // V72.1 (FR-72.1-34): optional start date.
        LocalDate startDate,
        // V102.1 (FR-102.1-06, -07): its own setting, and what keeps it out of view (null when in view).
        boolean hidden,
        HiddenByResponse hiddenBy
) {
}
