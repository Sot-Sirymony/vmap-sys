package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;
import java.util.Map;

/** V10 (SEC-09-05): a page of the security log, newest first, and the latest alerts. */
public record SecurityLogResponse(
        /** V33 (D-33-9): the page of events, in the shared page shape. */
        PagedResponse<SecurityEventResponse> events,
        List<String> recentAlerts,
        /**
         * V104 (FR-104-38, D-104-6): the names of the accounts on this page, looked
         * up now and never stored in the log; null for a viewer without "View users".
         * An id that is missing here belongs to a deleted account.
         */
        Map<Long, String> accountNames
) {
    public SecurityLogResponse {
        recentAlerts = Copies.list(recentAlerts);
        accountNames = accountNames == null ? null : Map.copyOf(accountNames);
    }
}
