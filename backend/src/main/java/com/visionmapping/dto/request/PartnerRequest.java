package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.OfferType;
import com.visionmapping.entity.enums.PartnerMotivator;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.WorkStyleArchetype;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PartnerRequest(
        @NotBlank @Size(max = 180) String name,
        @Size(max = 120) String role,
        @Size(max = 180) String organization,
        @Email @Size(max = 180) String email,
        @Size(max = 60) String phone,
        @Size(max = 120) String strength,
        @NotNull PartnerSupportType supportType,
        OfferType offerType,
        Long relatedVisionAreaId,
        Long relatedDreamId,
        Long relatedGoalId,
        Long relatedStepId,
        Long relatedTaskId,
        @NotNull PartnerStatus status,
        @Size(max = 3000) String notes,
        Boolean flagDishonesty,
        Boolean flagAnger,
        Boolean flagPoorJudgment,
        Boolean flagOutsizedReward,
        Boolean flagFlatteryPressure,
        Boolean flagGossip,
        Boolean flagDisregardBoundaries,
        @Size(max = 1000) String riskOverrideNote,
        PartnerMotivator primaryMotivator,
        WorkStyleArchetype workStyleType,
        // V66 (GS-FR-21): left out keeps what is saved; blank clears.
        @Size(max = 1000) String brings,
        @Size(max = 1000) String iOffer
) {
    /** The request before V66, with the V66 fields left out. */
    public PartnerRequest(String name, String role, String organization, String email, String phone, String strength, PartnerSupportType supportType, OfferType offerType, Long relatedVisionAreaId, Long relatedDreamId, Long relatedGoalId, Long relatedStepId, Long relatedTaskId, PartnerStatus status, String notes, Boolean flagDishonesty, Boolean flagAnger, Boolean flagPoorJudgment, Boolean flagOutsizedReward, Boolean flagFlatteryPressure, Boolean flagGossip, Boolean flagDisregardBoundaries, String riskOverrideNote, PartnerMotivator primaryMotivator, WorkStyleArchetype workStyleType) {
        this(name, role, organization, email, phone, strength, supportType, offerType, relatedVisionAreaId, relatedDreamId, relatedGoalId, relatedStepId, relatedTaskId, status, notes, flagDishonesty, flagAnger, flagPoorJudgment, flagOutsizedReward, flagFlatteryPressure, flagGossip, flagDisregardBoundaries, riskOverrideNote, primaryMotivator, workStyleType, null, null);
    }
}
