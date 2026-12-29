package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.PlanCommentPlace;
import java.time.Instant;

/** V138 (FR-138-01): for its writer only. */
public record PlanCommentResponse(Long id, PlanCommentPlace place, Long recordId, String body, boolean archived, Instant createdAt) {
}
