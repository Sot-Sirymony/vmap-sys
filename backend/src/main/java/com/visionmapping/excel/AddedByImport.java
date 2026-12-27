package com.visionmapping.excel;

import com.visionmapping.util.Copies;
import java.util.List;

/** V108 (FR-108-33): the ids one import added, kept so it can be undone. Never plan text. */
record AddedByImport(List<Long> areas, List<Long> dreams, List<Long> goals, List<Long> steps, List<Long> tasks, List<Long> obstacles,
                     List<Long> helpers, List<Long> partners, List<HelperLink> links) {

    AddedByImport {
        areas = Copies.list(areas);
        dreams = Copies.list(dreams);
        goals = Copies.list(goals);
        steps = Copies.list(steps);
        tasks = Copies.list(tasks);
        obstacles = Copies.list(obstacles);
        helpers = Copies.list(helpers);
        partners = Copies.list(partners);
        links = Copies.list(links);
    }

    /** A helper put on an obstacle that was in the plan before. */
    record HelperLink(Long obstacleId, Long helperId) {
    }
}
