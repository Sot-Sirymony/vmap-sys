package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/** V77 (BRD V77.0.0): what the sidebar reads from the server. */
public final class NavResponses {

    private NavResponses() {
    }

    /** FR-77-12: the saved sidebar choices; empty lists mean the default sidebar. */
    public record SidebarPreferencesResponse(List<String> hiddenGroups, List<String> hiddenLinks, List<String> pinned,
                                             List<String> signalsOff) {

        public SidebarPreferencesResponse {
            hiddenGroups = Copies.list(hiddenGroups);
            hiddenLinks = Copies.list(hiddenLinks);
            pinned = Copies.list(pinned);
            signalsOff = Copies.list(signalsOff);
        }

        /** A stored value written before a list existed: the missing list means none. */
        public SidebarPreferencesResponse withDefaults() {
            return new SidebarPreferencesResponse(orEmpty(hiddenGroups), orEmpty(hiddenLinks), orEmpty(pinned),
                    orEmpty(signalsOff));
        }

        private static List<String> orEmpty(List<String> values) {
            return values == null ? List.of() : values;
        }

        public static SidebarPreferencesResponse empty() {
            return new SidebarPreferencesResponse(List.of(), List.of(), List.of(), List.of());
        }
    }

    /**
     * FR-77-13: counts only, never titles. {@code today} is what Today lists as
     * due today or late (steps and tasks); {@code blockingObstacles} the open
     * obstacles on blocked work; {@code followUpsDue} the Follow-ups due rows.
     */
    public record NavAttentionResponse(int today, int blockingObstacles, int followUpsDue, boolean weeklyReviewDue,
                                       boolean monthlyReviewDue) {
    }
}
