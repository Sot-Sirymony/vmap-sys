package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.ExpectationAgreement;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Severity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.visionmapping.util.Copies;
import java.util.List;

public record ObstacleRequest(
        Long relatedDreamId,
        Long relatedGoalId,
        Long relatedStepId,
        Long relatedTaskId,
        @NotBlank @Size(max = 220) String title,
        @Size(max = 3000) String description,
        // V80 (FR-80-01, D-80-1): optional. A new obstacle guesses its type from its title and is Medium;
        // an edit that leaves them out keeps what is saved.
        ObstacleType obstacleType,
        Severity severity,
        // Optional, a single uppercase letter; ties allowed — see Dream.letterRank (FR-57).
        @Pattern(regexp = "^[A-Z]$", message = "Letter rank must be exactly one uppercase letter (A-Z).") String letterRank,
        @Size(max = 3000) String solution,
        @Size(max = 3000) String rootCause,
        @Size(max = 3000) String creativeAlternatives,
        @Size(max = 2000) String conflictIncident,
        @Size(max = 2000) String conflictCost,
        @Size(max = 2000) String conflictOtherPerspective,
        @Size(max = 2000) String conflictLesson,
        @Size(max = 2000) String conflictPrivateNote,
        @Size(max = 2000) String conflictNextAction,
        // FR-61.1: diagnostic only — see BR-50.
        @Size(max = 2000) String conflictExpectation,
        ExpectationAgreement conflictExpectationAgreed,
        // FR-62.1: completeness (not content) gates Resolved — see BR-51.
        Boolean conflictNoCharacterAttacks,
        Boolean conflictStayedOnIncident,
        Boolean conflictNoThreatsOrSarcasm,
        Boolean conflictDefinedWinWin,
        // FR-60.1: diagnostic only — see BR-49.
        @Size(max = 2000) String criticismOverstated,
        @Size(max = 2000) String criticismDelivery,
        @Size(max = 2000) String criticismSubstance,
        // V38 (D-38-3): the helpers on this obstacle, 0 to 10 (BR-38-1). Null
        // keeps the links as they are, so callers that don't know about helpers
        // (the Excel hierarchy import, block marking) never clear them.
        @Valid @Size(max = 10, message = "An obstacle can have at most 10 helpers.") List<ObstacleHelperLinkRequest> helpers,
        // V80 (FR-80-01): optional; a new obstacle is Open, an edit that leaves it out keeps its status.
        ObstacleStatus status
) {

    public ObstacleRequest {
        helpers = Copies.list(helpers);
    }
}
