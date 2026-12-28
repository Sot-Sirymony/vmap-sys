package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;

/**
 * V38 (D-38-3): one helper as the obstacle shows it. {@code archived} marks an
 * archived helper (BR-38-4). V38.9: {@code action} is the task or step made to
 * act on this help, or null.
 */
public record ObstacleHelperLinkResponse(
        Long helperId,
        String code,
        String name,
        HelperKind kind,
        ObstacleType category,
        Long partnerId,
        HelpStatus helpStatus,
        String note,
        boolean archived,
        Action action,
        // V109 (FR-109-23): the day this help was asked for, or null.
        java.time.LocalDate askedOn
) {

    /** The legacy shape, with no action. */
    public ObstacleHelperLinkResponse(Long helperId, String code, String name, HelperKind kind, ObstacleType category,
                                      Long partnerId, HelpStatus helpStatus, String note, boolean archived) {
        this(helperId, code, name, kind, category, partnerId, helpStatus, note, archived, null, null);
    }

    /**
     * V38.9: the task or step acting on this help. {@code stepId} is the step a
     * task sits on (the step itself for a step); {@code dreamId} opens it on the Vision Map.
     */
    public record Action(String kind, Long id, String title, com.visionmapping.entity.enums.WorkStatus status,
                         java.math.BigDecimal progressPercent, boolean archived, Long stepId, Long goalId, Long dreamId) {
    }
}
