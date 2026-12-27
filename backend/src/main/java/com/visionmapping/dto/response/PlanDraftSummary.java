package com.visionmapping.dto.response;

import com.visionmapping.util.PlanStages;
import java.time.Instant;

/**
 * V113 (FR-113-02, NFR-113-01): one unfinished Build my plan draft in the list of
 * plans in progress. It never carries the draft's content.
 */
public record PlanDraftSummary(Long dreamId, String dreamTitle, String stage, Instant updatedAt, Instant expiresAt) {

    /** V53 (FR-53-01): a stage name from before V53 is shown as the stage that now holds its content. */
    public PlanDraftSummary {
        stage = PlanStages.current(stage);
    }
}
