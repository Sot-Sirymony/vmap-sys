package com.visionmapping.dto.response;

import com.visionmapping.dto.response.ObstacleHelpResponses.PartnerMatch;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.util.Copies;
import java.util.List;

/**
 * V38 (D-38-10), V133: Match my helpers. The helpers that fit the obstacle,
 * best first; and partners that fit the type but are not helpers yet, to add
 * as one.
 */
public record HelperMatches(ObstacleType obstacleType, List<HelperMatch> helpers, List<PartnerMatch> partners) {

    /**
     * One helper that fits (V133); {@code sameCategory} is true when its category
     * is the obstacle's type, {@code named} when the obstacle names it, and
     * {@code matchedOn} holds the codes or words the two share.
     */
    public record HelperMatch(Long id, String code, String name, HelperKind kind, ObstacleType category,
                              boolean sameCategory, int openObstacles, boolean named, List<String> matchedOn) {

        public HelperMatch {
            matchedOn = Copies.list(matchedOn);
        }
    }

    public HelperMatches {
        helpers = Copies.list(helpers);
        partners = Copies.list(partners);
    }
}
