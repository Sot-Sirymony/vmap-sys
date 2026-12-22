package com.visionmapping.dto.request;

import org.jspecify.annotations.Nullable;

/** V76 (FR-76-53): includeDream also archives the dream the Dream Coach made for this plan. */
public record PlanUndoLastRequest(boolean includeDream) {

    public static boolean includesDream(@Nullable PlanUndoLastRequest request) {
        return request != null && request.includeDream();
    }
}
