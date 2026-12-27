package com.visionmapping.dto.response;

import java.time.Instant;

/**
 * V111 (FR-111-24): one of the person's unfinished plan drafts, without its content. newItems is what Add to my plan would add.
 * V113 (FR-113-02): expiresAt is the day the draft goes.
 */
public record PlanDraftSummary(Long dreamId, String dreamTitle, boolean currentDream, String stage, int newItems, Instant updatedAt,
        Instant expiresAt) {
}
