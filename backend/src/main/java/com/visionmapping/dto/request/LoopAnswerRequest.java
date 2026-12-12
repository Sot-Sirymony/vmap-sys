package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.FollowUpEventType;

/** V44 (FR-30, NFR-07): the answer to "Is it resolved?": RESOLVED, NOT_YET or ADD_NEXT. */
public record LoopAnswerRequest(FollowUpEventType answer) {
}
