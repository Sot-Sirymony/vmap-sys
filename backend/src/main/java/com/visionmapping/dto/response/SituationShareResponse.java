package com.visionmapping.dto.response;

import java.time.Instant;

/**
 * V134 (FR-134-34): whether my coach can read my situation, and exactly what they would read.
 *
 * @param available there is a coach to share with
 */
public record SituationShareResponse(boolean available, String coachName, boolean shared, Instant sharedOn, CoachSituationResponse preview) {
}
