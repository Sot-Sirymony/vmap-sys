package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Builder;

@Builder
public record DreamResponse(
        Long id,
        String code,
        Long visionAreaId,
        String title,
        String description,
        String whyImportant,
        String successDefinition,
        DreamType dreamType,
        Priority priority,
        // FR-57: optional intra-area label — a letter, not a strict order.
        String letterRank,
        LocalDate targetDate,
        // V38.6: the typed progress; counts while the dream has no active goals, or while progressCustom.
        java.math.BigDecimal progressPercent,
        // V38.13: true while progressPercent is used instead of the goals' average.
        boolean progressCustom,
        DreamStatus status,
        boolean moonshot,
        String moonshotVision,
        // FR-56: optional link to an image representing the fulfilled dream.
        String imageUrl,
        ScheduleMode scheduleMode,
        // FR-51: computed, never persisted — true only when scheduleMode is
        // TOP_DOWN_FIXED and this dream's targetDate is earlier than its
        // latest active goal's targetDate.
        boolean scheduleOverrun,
        String scheduleOverrunDetail,
        Boolean decisionSkippedResearch,
        Boolean decisionAssumedNoChange,
        Boolean decisionTrustedUnverifiedClaim,
        Boolean decisionJudgedByAppearance,
        Boolean decisionUnderTimePressure,
        Boolean decisionNoOutsideInput,
        Boolean decisionChasedEasyReward,
        Boolean decisionDismissedDisagreeingAdvice,
        // FR-55.4: non-null once BR-44's gate has cleared for this dream;
        // the gate never re-fires afterward.
        Instant decisionGateClearedAt,
        String commitmentSignedName,
        LocalDate commitmentStartDate,
        String commitmentFirstAction,
        Instant committedAt,
        Integer sortOrder,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        // V29 AR-FR-06: why it was archived, or null.
        String archiveReason,
        // V66 (D-66-3): the current dream.
        boolean current,
        // V72.1 (FR-72.1-34): optional start date.
        LocalDate startDate,
        // V102.1 (FR-102.1-06, -07): its own setting, and what keeps it out of view (null when in view).
        boolean hidden,
        HiddenByResponse hiddenBy
) {
}
