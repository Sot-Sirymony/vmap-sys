package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V44 (FR-03): a task's whole checklist, in order (0 to 10 items). */
public record ChecklistRequest(@Size(max = 10) List<@Valid Item> items) {

    public ChecklistRequest {
        items = com.visionmapping.util.Copies.list(items);
    }

    /** One item: its text, and whether it is done. */
    public record Item(@NotBlank @Size(max = 220) String title, boolean done) {
    }
}
