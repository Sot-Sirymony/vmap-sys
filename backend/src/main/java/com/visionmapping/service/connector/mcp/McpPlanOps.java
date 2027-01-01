package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V72.1: plan operations several tools share: the order of children
 * (FR-72.1-08), custom progress (FR-72.1-07), moves (FR-72.1-09) and the
 * date problems of the Timeline (FR-72.1-17, FR-72.1-37).
 */
@Component
@RequiredArgsConstructor
public class McpPlanOps {

    static final String ORDER = "order";
    /** V115: the place a moved goal or task had, kept for its undo. */
    static final String PLACE = "placeBefore";
    /** V147 (FR-147-15): how a change to a step's path and planned week is named in the history. */
    static final String PATH = "path";
    /** V148 (FR-148-13): the task that solving an obstacle took out of Blocked, kept in the change's before values. */
    static final String RELEASED_TASK = "releasedTask";
    static final List<String> PATH_FIELDS = List.of("backupPath", "switchTrigger", "activePath", "plannedWeek");

    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final McpSupport support;

    // -------------------------------------------------------------------- order

    /** The kind of the children of a parent kind, or null when it has none here. */
    @Nullable
    static McpKind childKind(McpKind parent) {
        return switch (parent) {
            case AREA -> McpKind.DREAM;
            case DREAM -> McpKind.GOAL;
            case GOAL -> McpKind.STEP;
            case STEP -> McpKind.TASK;
            default -> null;
        };
    }

    /** The parent kind of a child kind, or null for a vision area. */
    @Nullable
    static McpKind parentKind(McpKind child) {
        return switch (child) {
            case DREAM -> McpKind.AREA;
            case GOAL -> McpKind.DREAM;
            case STEP -> McpKind.GOAL;
            case TASK -> McpKind.STEP;
            default -> null;
        };
    }

    /** The request field that holds a child's parent id. */
    static String parentField(McpKind child) {
        return switch (child) {
            case DREAM -> "visionAreaId";
            case GOAL -> "dreamId";
            case STEP -> "goalId";
            case TASK -> "stepId";
            default -> throw new McpToolException("A " + child.label() + " has no parent to move to.");
        };
    }

    /** The active children of a parent, in their current order. */
    List<Object> children(McpKind parent, Long parentId) {
        return switch (parent) {
            case AREA -> sorted(dreams.listDreams(ArchiveFilter.ACTIVE_ONLY), d -> parentId.equals(d.visionAreaId()),
                    DreamResponse::sortOrder, DreamResponse::id);
            case DREAM -> sorted(goals.listGoals(ArchiveFilter.ACTIVE_ONLY), g -> parentId.equals(g.dreamId()),
                    GoalResponse::sortOrder, GoalResponse::id);
            case GOAL -> sorted(steps.listSteps(ArchiveFilter.ACTIVE_ONLY), s -> parentId.equals(s.goalId()),
                    VisionStepResponse::sequenceNumber, VisionStepResponse::id);
            case STEP -> sorted(tasks.listTasks(ArchiveFilter.ACTIVE_ONLY), t -> parentId.equals(t.stepId()),
                    TaskItemResponse::sortOrder, TaskItemResponse::id);
            default -> throw new McpToolException("A " + parent.label() + " has no children to order.");
        };
    }

    private static <T> List<Object> sorted(List<T> all, java.util.function.Predicate<T> under, Function<T, Integer> order,
                                           Function<T, Long> id) {
        return all.stream().filter(under)
                .sorted(Comparator.comparing(order, Comparator.nullsLast(Comparator.naturalOrder())).thenComparing(id))
                .map(Object.class::cast).toList();
    }

    List<Long> childIds(McpKind parent, Long parentId) {
        return children(parent, parentId).stream().map(support.records()::id).toList();
    }

    /** Saves a new order of a parent's children and stores the old one for undo. */
    void reorder(String tool, McpKind parent, Object parentRecord, List<Long> ordered, @Nullable String batchId) {
        Long parentId = support.records().id(parentRecord);
        List<Long> before = childIds(parent, parentId);
        if (before.equals(ordered)) {
            return;
        }
        saveOrder(parent, parentId, ordered);
        McpRecordMerge.Diff diff = new McpRecordMerge.Diff(Map.of(ORDER, support.merge().tree(before)),
                Map.of(ORDER, support.merge().tree(ordered)));
        support.recordChange(tool, parent.name(), parentId, support.records().code(parentRecord), "reordered", diff, batchId);
    }

    void saveOrder(McpKind parent, Long parentId, List<Long> ordered) {
        switch (parent) {
            case AREA -> dreams.reorderDreams(parentId, ordered);
            case DREAM -> goals.reorderGoals(parentId, ordered);
            case GOAL -> steps.reorderSteps(parentId, ordered);
            case STEP -> tasks.reorderTasks(parentId, ordered);
            default -> throw new McpToolException("A " + parent.label() + " has no children to order.");
        }
    }

    /** The highest place number of a goal's active steps, 0 when it has none. */
    int lastSequence(Long goalId) {
        return children(McpKind.GOAL, goalId).stream().map(VisionStepResponse.class::cast)
                .map(VisionStepResponse::sequenceNumber).filter(java.util.Objects::nonNull).max(Integer::compare).orElse(0);
    }

    /** V115: the place number a goal or task had under the parent it was moved back to. */
    void putBackPlace(McpKind kind, Long id, @Nullable Integer place) {
        if (kind == McpKind.TASK) {
            tasks.putBackPlace(id, place);
        } else {
            goals.putBackPlace(id, place);
        }
    }

    /** Moves one child to a 1-based place among its siblings. */
    static List<Long> placed(List<Long> current, Long id, int position) {
        List<Long> order = new ArrayList<>(current);
        order.remove(id);
        int index = Math.max(0, Math.min(order.size(), position - 1));
        order.add(index, id);
        return order;
    }

    // ----------------------------------------------------------------- progress

    /** FR-72.1-07: sets a custom progress, or clears it when percent is null. */
    Object setProgress(McpKind kind, Long id, @Nullable BigDecimal percent) {
        return switch (kind) {
            case DREAM -> percent == null ? dreams.clearDreamCustomProgress(id) : dreams.updateDreamProgress(id, percent);
            case GOAL -> percent == null ? goals.clearGoalCustomProgress(id) : goals.updateGoalProgress(id, percent);
            case STEP -> percent == null ? steps.clearStepCustomProgress(id) : steps.updateStepProgress(id, percent);
            default -> throw new McpToolException("Custom progress is set on a dream, goal or step. For a task, use update_task.");
        };
    }

    // ------------------------------------------------------------ date problems

    /** One date problem, as the Timeline lists it. */
    record DateProblem(String code, String problem) {
    }

    /**
     * FR-72.1-17, FR-72.1-36, FR-72.1-37: start after target, children that
     * start before or end after their parent, items with a target but no start,
     * items past their date that are not completed, and items with no date.
     */
    List<DateProblem> dateProblems(LocalDate today) {
        List<DreamResponse> allDreams = dreams.listDreams(ArchiveFilter.ACTIVE_ONLY);
        List<GoalResponse> allGoals = goals.listGoals(ArchiveFilter.ACTIVE_ONLY);
        List<VisionStepResponse> allSteps = steps.listSteps(ArchiveFilter.ACTIVE_ONLY);
        List<TaskItemResponse> allTasks = tasks.listTasks(ArchiveFilter.ACTIVE_ONLY);
        Map<Long, Span> dreamSpans = allDreams.stream().collect(Collectors.toMap(DreamResponse::id,
                d -> new Span(d.code(), d.startDate(), d.targetDate()), (a, b) -> a, LinkedHashMap::new));
        Map<Long, Span> goalSpans = allGoals.stream().collect(Collectors.toMap(GoalResponse::id,
                g -> new Span(g.code(), g.startDate(), g.targetDate()), (a, b) -> a, LinkedHashMap::new));
        Map<Long, Span> stepSpans = allSteps.stream().collect(Collectors.toMap(VisionStepResponse::id,
                s -> new Span(s.code(), s.startDate(), s.targetDate()), (a, b) -> a, LinkedHashMap::new));
        List<DateProblem> problems = new ArrayList<>();
        allDreams.forEach(d -> own(problems, dreamSpans.get(d.id()), d.status() == DreamStatus.COMPLETED, today));
        allGoals.forEach(g -> {
            own(problems, goalSpans.get(g.id()), g.status() == WorkStatus.COMPLETED, today);
            inside(problems, goalSpans.get(g.id()), dreamSpans.get(g.dreamId()));
        });
        allSteps.forEach(s -> {
            own(problems, stepSpans.get(s.id()), s.status() == WorkStatus.COMPLETED, today);
            inside(problems, stepSpans.get(s.id()), goalSpans.get(s.goalId()));
        });
        allTasks.forEach(t -> {
            Span span = new Span(t.code(), t.startDate(), t.dueDate());
            own(problems, span, t.status() == WorkStatus.COMPLETED, today);
            inside(problems, span, stepSpans.get(t.stepId()));
        });
        return problems;
    }

    private record Span(String code, @Nullable LocalDate start, @Nullable LocalDate end) {
    }

    private static void own(List<DateProblem> problems, Span span, boolean completed, LocalDate today) {
        if (span.start() != null && span.end() != null && span.start().isAfter(span.end())) {
            problems.add(new DateProblem(span.code(), "starts " + span.start() + ", after it ends " + span.end()));
        }
        if (span.end() == null) {
            problems.add(new DateProblem(span.code(), "has no target or due date"));
        } else if (span.start() == null) {
            problems.add(new DateProblem(span.code(), "has a target date but no start date"));
        }
        if (span.end() != null && span.end().isBefore(today) && !completed) {
            problems.add(new DateProblem(span.code(), "is past its date " + span.end() + " and not completed"));
        }
    }

    private static void inside(List<DateProblem> problems, Span child, @Nullable Span parent) {
        if (parent == null) {
            return;
        }
        if (child.start() != null && parent.start() != null && child.start().isBefore(parent.start())) {
            problems.add(new DateProblem(child.code(), "starts " + child.start() + ", before " + parent.code()
                    + " starts " + parent.start()));
        }
        if (child.end() != null && parent.end() != null && child.end().isAfter(parent.end())) {
            problems.add(new DateProblem(child.code(), "ends " + child.end() + ", after " + parent.code()
                    + " ends " + parent.end()));
        }
    }
}
