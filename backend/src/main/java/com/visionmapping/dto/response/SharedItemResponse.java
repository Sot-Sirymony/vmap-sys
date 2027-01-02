package com.visionmapping.dto.response;

import java.time.Instant;

/**
 * V108 (FR-108-16): one thing the person shares, for the page Shared by me: a
 * link to a plan or a report, or a report or My situation (V134) shared with their coach. Only its
 * owner gets it. The address of a link is not in it, because only its hash is
 * kept.
 *
 * @param recordId the dream or the report; the person for My situation
 * @param sharedFor the partner named for a plan, or the coach; null when nobody was named
 * @param open neither stopped nor past its end; always true for a coach
 * @param paused open, but opens nothing now, because its dream or report is archived or hidden
 */
public record SharedItemResponse(Kind kind, Long id, Long recordId, String title, String sharedFor, Instant createdAt,
                                 Instant expiresAt, Instant revokedAt, boolean open, boolean paused, Integer viewCount,
                                 Instant lastViewedAt) {

    /** What is shared, and how. */
    public enum Kind { PLAN, REPORT, COACH, SITUATION }
}
