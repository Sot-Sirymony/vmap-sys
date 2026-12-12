package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/**
 * V44 (FR-34): a participant's follow-ups, read-only for their coach, with how
 * many open obstacles and pending partners have no next action.
 */
public record CoachNextActionsResponse(List<FollowUpResponse> followUps, int obstaclesWithoutNextAction, int partnersWithoutNextAction) {

    public CoachNextActionsResponse {
        followUps = Copies.list(followUps);
    }
}
