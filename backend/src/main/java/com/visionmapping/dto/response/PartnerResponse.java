package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.OfferType;
import com.visionmapping.entity.enums.PartnerMotivator;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.WorkStyleArchetype;
import java.time.Instant;
import lombok.Builder;

@Builder(toBuilder = true)
public record PartnerResponse(
        Long id,
        String code,
        String name,
        String role,
        String organization,
        String email,
        String phone,
        String strength,
        PartnerSupportType supportType,
        OfferType offerType,
        Long relatedVisionAreaId,
        Long relatedDreamId,
        Long relatedGoalId,
        Long relatedStepId,
        Long relatedTaskId,
        PartnerStatus status,
        String notes,
        Boolean flagDishonesty,
        Boolean flagAnger,
        Boolean flagPoorJudgment,
        Boolean flagOutsizedReward,
        Boolean flagFlatteryPressure,
        Boolean flagGossip,
        Boolean flagDisregardBoundaries,
        String riskOverrideNote,
        PartnerMotivator primaryMotivator,
        // FR-50.2: non-null once the BR-39 gate has cleared for this
        // partner; the gate never re-fires afterward.
        Instant vettedAt,
        // FR-49.3: the user's own estimate, never a partner self-report.
        WorkStyleArchetype workStyleType,
        boolean archived,
        // V38.10: the task or step made to act on it, or null.
        ObstacleHelperLinkResponse.Action action,
        // V44 (FR-22): the last time the user was in touch, from the contact log.
        java.time.LocalDate lastContactOn,
        Instant createdAt,
        Instant updatedAt,
        // V66 (GS-FR-21, D-66-5): what they bring, what I offer, and the stage the status shows as.
        String brings,
        String iOffer,
        String stage,
        // V109 (FR-109-18): the open obstacles this person helps with; filled by the list only.
        java.util.List<OpenObstacle> openObstacles
) {
    public PartnerResponse {
        openObstacles = com.visionmapping.util.Copies.list(openObstacles);
    }

    /** One open obstacle a person is on, and how far the help is. */
    public record OpenObstacle(Long obstacleId, String title, com.visionmapping.entity.enums.HelpStatus helpStatus,
                               java.time.LocalDate askedOn) {
    }
}
