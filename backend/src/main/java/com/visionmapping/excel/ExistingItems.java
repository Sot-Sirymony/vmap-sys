package com.visionmapping.excel;

import com.visionmapping.dto.response.ObstacleHelperLinkResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * V108 (FR-108-31): the active plan by kind, place and title, read once, so a
 * file of thousands of rows is compared in memory. Case and extra spaces do not
 * make a title another one.
 */
final class ExistingItems {

    /** What a row can be; the name is only used to keep the kinds apart. */
    enum Kind { AREA, DREAM, GOAL, STEP, TASK, OBSTACLE, HELPER }

    private final Map<String, List<Long>> idsByPlace = new HashMap<>();
    private final Map<String, Integer> used = new HashMap<>();
    private final Map<Long, Set<Long>> helpersByObstacle = new HashMap<>();

    private ExistingItems() {
    }

    /** For "Add them again": nothing counts as there. */
    static ExistingItems none() {
        return new ExistingItems();
    }

    static ExistingItems of(ImportServices services) {
        ExistingItems items = new ExistingItems();
        ArchiveFilter active = ArchiveFilter.ACTIVE_ONLY;
        VisionAreaService areas = services.visionAreas();
        DreamService dreams = services.dreams();
        GoalService goals = services.goals();
        VisionStepService steps = services.steps();
        TaskItemService tasks = services.tasks();
        ObstacleService obstacles = services.obstacles();
        HelperService helpers = services.helpers();
        areas.listVisionAreas(active).forEach(item -> items.add(Kind.AREA, "", item.name(), item.id()));
        dreams.listDreams(active).forEach(item -> items.add(Kind.DREAM, String.valueOf(item.visionAreaId()), item.title(), item.id()));
        goals.listGoals(active).forEach(item -> items.add(Kind.GOAL, String.valueOf(item.dreamId()), item.title(), item.id()));
        steps.listSteps(active).forEach(item -> items.add(Kind.STEP, String.valueOf(item.goalId()), item.title(), item.id()));
        tasks.listTasks(active).forEach(item -> items.add(Kind.TASK, String.valueOf(item.stepId()), item.title(), item.id()));
        for (ObstacleResponse item : obstacles.listObstacles(active)) {
            items.add(Kind.OBSTACLE, placeOf(item), item.title(), item.id());
            items.helpersByObstacle.put(item.id(), new HashSet<>(item.helpers().stream().map(ObstacleHelperLinkResponse::helperId).toList()));
        }
        helpers.listActiveHelpers().forEach(item -> items.add(Kind.HELPER, item.category().name(), item.name(), item.id()));
        return items;
    }

    private static String placeOf(ObstacleResponse item) {
        return obstaclePlace(text(item.relatedTaskId()), text(item.relatedStepId()), text(item.relatedGoalId()), text(item.relatedDreamId()));
    }

    @Nullable
    private static String text(@Nullable Long id) {
        return id == null ? null : id.toString();
    }

    /** An obstacle stands where it is most exact: its task, else its step, goal or dream. */
    static String obstaclePlace(@Nullable String task, @Nullable String step, @Nullable String goal, @Nullable String dream) {
        if (task != null) {
            return "task " + task;
        }
        if (step != null) {
            return "step " + step;
        }
        if (goal != null) {
            return "goal " + goal;
        }
        return dream == null ? "" : "dream " + dream;
    }

    private void add(Kind kind, String place, String title, Long id) {
        idsByPlace.computeIfAbsent(key(kind, place, title), key -> new ArrayList<>()).add(id);
    }

    private static String key(Kind kind, String place, String title) {
        return kind + "|" + place + "|" + title.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    /**
     * The record this row is, or null when it is new. When several have the same
     * title in one place, the row's own ID decides, and otherwise their order.
     */
    @Nullable
    Long find(Kind kind, String place, String title, @Nullable String workbookId) {
        String key = key(kind, place, title);
        List<Long> ids = idsByPlace.get(key);
        if (ids == null) {
            return null;
        }
        for (Long id : ids) {
            if (id.toString().equals(workbookId)) {
                return id;
            }
        }
        int turn = used.merge(key, 1, Integer::sum) - 1;
        return ids.get(Math.min(turn, ids.size() - 1));
    }

    Set<Long> helpersOf(ImportRow obstacle) {
        return obstacle.alreadyThere() ? helpersByObstacle.getOrDefault(obstacle.id(), Set.of()) : Set.of();
    }
}
