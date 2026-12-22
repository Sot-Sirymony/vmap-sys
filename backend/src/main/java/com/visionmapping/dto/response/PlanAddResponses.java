package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;

/** V76 Phase 4: what Add plan will do, and the last plan added to a dream. */
public final class PlanAddResponses {

    private PlanAddResponses() {
    }

    /**
     * FR-76-43: the names of everything the add will create. helpers are the
     * people and resources on the obstacles; contacts are new partners To
     * contact; links are people already in Partners.
     */
    public record Creates(List<String> goals, List<String> steps, List<String> tasks, List<String> obstacles, List<String> helpers,
                          List<String> contacts, List<String> links) {
        public Creates {
            goals = Copies.list(goals);
            steps = Copies.list(steps);
            tasks = Copies.list(tasks);
            obstacles = Copies.list(obstacles);
            helpers = Copies.list(helpers);
            contacts = Copies.list(contacts);
            links = Copies.list(links);
        }
    }

    /** FR-76-44: one saved thing the add will change: STEP_COMPLEX (itemKey is the step's draft key) or REVIEWS. */
    public record Change(String kind, String itemKey, String title) {
    }

    /** FR-76-43, FR-76-44: what Add plan will create and change. */
    public record AddPreview(Creates creates, List<Change> changes) {
        public AddPreview {
            changes = Copies.list(changes);
        }
    }

    /** FR-76-52: the last plan added to a dream that can still be undone; coachDream when the Dream Coach made the dream for it. */
    public record LastAdd(Instant addedAt, Instant undoUntil, int goals, int steps, int tasks, boolean coachDream) {
    }
}
