package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.LifecycleStatus;
import com.visionmapping.entity.enums.Priority;
import java.time.Instant;

public record VisionAreaResponse(
        Long id,
        String code,
        String name,
        String description,
        String visionStatement,
        Priority priority,
        String letterRank,
        LifecycleStatus status,
        Integer sortOrder,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        // V102.1 (FR-102.1-06, -07): its own setting, and what keeps it out of view (null when in view).
        boolean hidden,
        HiddenByResponse hiddenBy
) {
}
