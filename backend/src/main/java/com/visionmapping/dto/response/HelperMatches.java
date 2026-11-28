package com.visionmapping.dto.response;

import com.visionmapping.dto.response.ObstacleHelpResponses.PartnerMatch;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.util.Copies;
import java.util.List;

/**
 * V38 (D-38-10): Match my helpers. Helpers ranked by category, then by those
 * already helping open obstacles, then by name; and partners that fit the type
 * but are not helpers yet, to add as one.
 */
public record HelperMatches(ObstacleType obstacleType, List<HelperMatch> helpers, List<PartnerMatch> partners) {

    /** One helper; {@code sameCategory} is true when its category is the obstacle's type. */
    public record HelperMatch(Long id, String code, String name, HelperKind kind, ObstacleType category,
                              boolean sameCategory, int openObstacles) {
    }

    public HelperMatches {
        helpers = Copies.list(helpers);
        partners = Copies.list(partners);
    }
}
