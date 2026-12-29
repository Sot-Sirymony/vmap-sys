package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V130 (FR-130-08): the names and links of the plan, for pickers and filters. Archived records are left out. */
public record PlanNamesResponse(List<PlanName> visionAreas, List<PlanName> dreams, List<PlanName> goals,
                                List<PlanName> steps, List<PlanName> tasks) {

    public PlanNamesResponse {
        visionAreas = Copies.list(visionAreas);
        dreams = Copies.list(dreams);
        goals = Copies.list(goals);
        steps = Copies.list(steps);
        tasks = Copies.list(tasks);
    }

    /** One record; parentId is the record one level up, and null for a vision area. */
    public record PlanName(Long id, String code, String title, @Nullable Long parentId, String status) {
    }
}
