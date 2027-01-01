package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.ObstacleHelperLinkResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.ObstaclePlacement;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.util.Copies;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.function.Predicate;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V148 (FR-148-01 to FR-148-07): obstacles as Claude sees them, in a list and
 * in full. Everything is built field by field, so the written conflict and
 * criticism notes never leave the app (BR-148-02).
 */
@Component
@RequiredArgsConstructor
public class McpObstacles {

    /** BR-26: accepting an obstacle needs this many other ways around it, one per line. */
    static final int WAYS_NEEDED = 3;

    /** FR-148-11: the four yes-or-no answers about a conflict: the argument, and the app's field. */
    static final Map<String, String> ANSWERS = answers();

    private static final Map<String, Predicate<ObstacleResponse>> FILTERS = filters();

    private final McpSupport support;
    private final McpDetails details;
    private final ObstacleService obstacles;
    private final DreamService dreams;
    private final VisionStepService steps;
    private final TaskItemService tasks;

    private static Map<String, String> answers() {
        Map<String, String> answers = new LinkedHashMap<>();
        answers.put("no_character_attacks", "conflictNoCharacterAttacks");
        answers.put("stayed_on_incident", "conflictStayedOnIncident");
        answers.put("no_threats_or_sarcasm", "conflictNoThreatsOrSarcasm");
        answers.put("defined_win_win", "conflictDefinedWinWin");
        return java.util.Collections.unmodifiableMap(answers);
    }

    private static Map<String, Predicate<ObstacleResponse>> filters() {
        Map<String, Predicate<ObstacleResponse>> filters = new LinkedHashMap<>();
        filters.put("open", McpObstacles::open);
        filters.put("closed", obstacle -> !open(obstacle));
        filters.put("needs_step", McpObstacles::needsStep);
        for (String step : List.of("find_help", "ask", "waiting", "follow_up", "write_answer", "close")) {
            filters.put(step, obstacle -> step.toUpperCase(Locale.ROOT).equals(obstacle.nextStep()));
        }
        return java.util.Collections.unmodifiableMap(filters);
    }

    static List<String> filterNames() {
        return List.copyOf(FILTERS.keySet());
    }

    static boolean open(ObstacleResponse obstacle) {
        return obstacle.status() == ObstacleStatus.OPEN || obstacle.status() == ObstacleStatus.IN_PROGRESS;
    }

    /** The app's "Not on a step yet" (BL-FR-05, BL-FR-09): open, and not on a live step or task. */
    static boolean needsStep(ObstacleResponse obstacle) {
        return open(obstacle) && !obstacle.archived()
                && (obstacle.anchorArchived() || (obstacle.placement() == ObstaclePlacement.NONE && !obstacle.placementExempt()));
    }

    ObstacleResponse get(Long id) {
        return (ObstacleResponse) support.records().get(McpKind.OBSTACLE, id);
    }

    /** The obstacle as it is after a change made in this call. */
    ObstacleResponse fresh(Long id) {
        support.evictCaches();
        return get(id);
    }

    // ------------------------------------------------------------------- lists

    /** FR-148-01 to FR-148-04: the obstacles on an item and below it, in one state, archived ones when wanted. */
    List<Map<String, Object>> list(McpCatalogKind.Query query) {
        Predicate<ObstacleResponse> wanted = under(query.parentRef()).and(state(query.filter()));
        Places places = places();
        return obstacles.listObstacles(query.includeArchived() ? ArchiveFilter.INCLUDE_ARCHIVED : ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(wanted)
                .map(obstacle -> row(obstacle, places))
                .toList();
    }

    private static Predicate<ObstacleResponse> state(@Nullable String filter) {
        return filter == null ? obstacle -> true : Objects.requireNonNull(FILTERS.get(filter));
    }

    private Predicate<ObstacleResponse> under(@Nullable String ref) {
        if (ref == null) {
            return obstacle -> true;
        }
        McpRecords.Found found = support.records().findByCode(ref);
        Long id = support.records().id(found.record());
        Function<ObstacleResponse, Long> parent = switch (found.kind()) {
            case DREAM -> ObstacleResponse::relatedDreamId;
            case GOAL -> ObstacleResponse::relatedGoalId;
            case STEP -> ObstacleResponse::relatedStepId;
            case TASK -> ObstacleResponse::relatedTaskId;
            default -> throw new McpToolException("Give the code of a dream, goal, step or task as parent.");
        };
        return obstacle -> id.equals(parent.apply(obstacle));
    }

    /** One obstacle in short, with the item it sits on. */
    Map<String, Object> row(ObstacleResponse obstacle) {
        return row(obstacle, places());
    }

    private Map<String, Object> row(ObstacleResponse obstacle, Places places) {
        Map<String, Object> row = support.obstacleSummary(obstacle);
        String on = places.of(obstacle);
        if (on != null) {
            row.put("on", on);
        }
        return row;
    }

    private Places places() {
        return new Places(
                names(dreams.listDreams(ArchiveFilter.INCLUDE_ARCHIVED), DreamResponse::id, dream -> dream.code() + " " + dream.title()),
                names(steps.listSteps(ArchiveFilter.INCLUDE_ARCHIVED), VisionStepResponse::id, step -> step.code() + " " + step.title()),
                names(tasks.listTasks(ArchiveFilter.INCLUDE_ARCHIVED), TaskItemResponse::id, task -> task.code() + " " + task.title()));
    }

    private static <T> Map<Long, String> names(List<T> items, Function<T, Long> id, Function<T, String> name) {
        Map<Long, String> names = new LinkedHashMap<>();
        items.forEach(item -> names.put(id.apply(item), name.apply(item)));
        return names;
    }

    /** The names of the items obstacles sit on, read once for a whole list. */
    private record Places(Map<Long, String> dreams, Map<Long, String> steps, Map<Long, String> tasks) {

        private Places {
            dreams = Copies.map(dreams);
            steps = Copies.map(steps);
            tasks = Copies.map(tasks);
        }

        @Nullable
        String of(ObstacleResponse obstacle) {
            if (obstacle.relatedTaskId() != null) {
                return tasks.get(obstacle.relatedTaskId());
            }
            return obstacle.relatedStepId() != null ? steps.get(obstacle.relatedStepId()) : dreams.get(obstacle.relatedDreamId());
        }
    }

    // ----------------------------------------------------------------- in full

    /** FR-148-05, FR-148-06, FR-148-11: one obstacle with its place, its helpers' progress and what closing still needs. */
    Map<String, Object> full(ObstacleResponse obstacle) {
        Map<String, Object> answer = details.of(McpKind.OBSTACLE, obstacle);
        if (obstacle.nextStepHelperId() != null) {
            obstacle.helpers().stream().filter(link -> obstacle.nextStepHelperId().equals(link.helperId())).findFirst()
                    .ifPresent(link -> answer.put("next_step_helper", link.code() + " " + link.name()));
        }
        ObstacleHelperLinkResponse.Action action = obstacle.action();
        if (action != null) {
            answer.put("action", McpSupport.actionSummary(action));
        }
        if (obstacle.obstacleType() == ObstacleType.PARTNER) {
            conflictAnswers(obstacle).forEach((name, value) -> {
                if (value != null) {
                    answer.put(name, value);
                }
            });
        }
        if (open(obstacle)) {
            answer.put("to_resolve", missingToResolve(obstacle));
            answer.put("to_accept", missingToAccept(obstacle));
        }
        return answer;
    }

    /** FR-148-07: solved obstacles of the same type, so what worked before is at hand. */
    List<Map<String, Object>> related(Long id) {
        return obstacles.relatedObstacles(id).stream().map(obstacle -> {
            Map<String, Object> row = support.obstacleSummary(obstacle);
            row.put("root_cause", obstacle.rootCause());
            if (obstacle.creativeAlternatives() != null) {
                row.put("creative_alternatives", obstacle.creativeAlternatives());
            }
            return row;
        }).toList();
    }

    private static Map<String, Boolean> conflictAnswers(ObstacleResponse obstacle) {
        Map<String, Boolean> answers = new LinkedHashMap<>();
        answers.put("no_character_attacks", obstacle.conflictNoCharacterAttacks());
        answers.put("stayed_on_incident", obstacle.conflictStayedOnIncident());
        answers.put("no_threats_or_sarcasm", obstacle.conflictNoThreatsOrSarcasm());
        answers.put("defined_win_win", obstacle.conflictDefinedWinWin());
        return answers;
    }

    /** BR-25, BR-51, in the words of update_obstacle; "ready" when nothing is missing. */
    private static List<String> missingToResolve(ObstacleResponse obstacle) {
        List<String> missing = new ArrayList<>();
        if (obstacle.rootCause() == null || obstacle.rootCause().isBlank()) {
            missing.add("root_cause");
        }
        if (obstacle.obstacleType() == ObstacleType.PARTNER) {
            conflictAnswers(obstacle).forEach((name, value) -> {
                if (value == null) {
                    missing.add(name);
                }
            });
        }
        return missing.isEmpty() ? List.of("ready") : missing;
    }

    /** BR-26. */
    private static List<String> missingToAccept(ObstacleResponse obstacle) {
        long ways = obstacle.creativeAlternatives() == null ? 0
                : obstacle.creativeAlternatives().lines().filter(line -> !line.isBlank()).count();
        return ways >= WAYS_NEEDED ? List.of("ready")
                : List.of("creative_alternatives: " + (WAYS_NEEDED - ways) + " more, one per line");
    }
}
