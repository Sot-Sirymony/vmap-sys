package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import lombok.Builder;

/**
 * V38 (D-38-8): a helper with how many open obstacles it is on and its help
 * status counts. {@code obstacles} is filled only when one helper is read.
 */
@Builder(toBuilder = true)
public record HelperResponse(
        Long id,
        String code,
        String referenceCode,
        ObstacleType category,
        HelperKind kind,
        String name,
        String details,
        String linkUrl,
        Long partnerId,
        String partnerName,
        // V48 (FR-48-08): the partner's email and status, read from the partner.
        String partnerEmail,
        com.visionmapping.entity.enums.PartnerStatus partnerStatus,
        boolean partnerArchived,
        boolean archived,
        int openObstacles,
        int toAsk,
        int asked,
        int helping,
        int done,
        // V106: obstacles this person cannot help with.
        int cannotHelp,
        List<LinkedObstacle> obstacles,
        Instant createdAt,
        Instant updatedAt,
        // V80 (FR-80-02): true when this save linked the helper to a partner the user already had, by name.
        boolean partnerMatched,
        // V80 (FR-80-14): the latest day this helper was asked and has not answered yet; null when none is waiting.
        java.time.LocalDate lastAskedOn
) {

    /** One obstacle this helper is on. */
    public record LinkedObstacle(Long obstacleId, String title, ObstacleType obstacleType, ObstacleStatus status,
                                 HelpStatus helpStatus, String note, ObstacleHelperLinkResponse.Action action) {
    }

    public HelperResponse {
        obstacles = Copies.list(obstacles);
    }
}
