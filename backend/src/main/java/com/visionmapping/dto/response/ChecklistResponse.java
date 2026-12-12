package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/** V44 (FR-03): a task's checklist, in order, with how many items are done. */
public record ChecklistResponse(Long taskId, List<Item> items, int done, int total) {

    public ChecklistResponse {
        items = Copies.list(items);
    }

    public record Item(Long id, int position, String title, boolean done) {
    }

    /** The counts for one task, for boards and lists. */
    public record Count(Long taskId, int done, int total) {
    }
}
