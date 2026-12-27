package com.visionmapping.service.move;

import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * One person's active plan, loaded once for a move: the records as
 * {@link DateNode}s in a tree, and the entities to save the new dates on.
 */
@Component
@RequiredArgsConstructor
public class PlanTree {

    private final DreamRepository dreams;
    private final GoalRepository goals;
    private final VisionStepRepository steps;
    private final TaskItemRepository tasks;

    /** The loaded plan of one person. */
    public static final class Loaded {

        private final Map<MoveKind, Map<Long, DateNode>> nodes = new java.util.EnumMap<>(MoveKind.class);
        private final Map<Long, Dream> dreams = new LinkedHashMap<>();
        private final Map<Long, Goal> goals = new LinkedHashMap<>();
        private final Map<Long, VisionStep> steps = new LinkedHashMap<>();
        private final Map<Long, TaskItem> tasks = new LinkedHashMap<>();

        private Loaded() {
            for (MoveKind kind : MoveKind.values()) {
                nodes.put(kind, new LinkedHashMap<>());
            }
        }

        @Nullable
        public DateNode find(MoveKind kind, Long id) {
            return nodes.get(kind).get(id);
        }

        /** The record, or 404: it is archived, gone or another person's. */
        public DateNode require(MoveKind kind, Long id) {
            DateNode node = find(kind, id);
            if (node == null) {
                String name = kind.name().charAt(0) + kind.name().substring(1).toLowerCase(Locale.ROOT);
                throw new ResourceNotFoundException(name + " not found: " + id);
            }
            return node;
        }

        public Dream dream(Long id) {
            return dreams.get(id);
        }

        public Goal goal(Long id) {
            return goals.get(id);
        }

        public VisionStep step(Long id) {
            return steps.get(id);
        }

        public TaskItem task(Long id) {
            return tasks.get(id);
        }

        private void add(DateNode node, @Nullable DateNode parent) {
            nodes.get(node.kind()).put(node.id(), node);
            if (parent != null) {
                parent.addChild(node);
            }
        }
    }

    public Loaded load(Long userId) {
        Loaded plan = new Loaded();
        for (Dream dream : byId(dreams.findByUser_IdAndArchivedFalse(userId), Dream::getId)) {
            plan.dreams.put(dream.getId(), dream);
            plan.add(node(MoveKind.DREAM, dream.getId(), dream.getTitle(), dream.getStartDate(), dream.getTargetDate(),
                    dream.getStatus() == DreamStatus.COMPLETED, dream.getScheduleMode() == ScheduleMode.TOP_DOWN_FIXED), null);
        }
        for (Goal goal : byId(goals.findByUser_IdAndArchivedFalse(userId), Goal::getId)) {
            plan.goals.put(goal.getId(), goal);
            plan.add(node(MoveKind.GOAL, goal.getId(), goal.getTitle(), goal.getStartDate(), goal.getTargetDate(),
                    goal.getStatus() == WorkStatus.COMPLETED, goal.getScheduleMode() == ScheduleMode.TOP_DOWN_FIXED),
                    plan.find(MoveKind.DREAM, goal.getDream().getId()));
        }
        for (VisionStep step : byId(steps.findByUser_IdAndArchivedFalse(userId), VisionStep::getId)) {
            plan.steps.put(step.getId(), step);
            plan.add(node(MoveKind.STEP, step.getId(), step.getTitle(), step.getStartDate(), step.getTargetDate(),
                    step.getStatus() == WorkStatus.COMPLETED, false), plan.find(MoveKind.GOAL, step.getGoal().getId()));
        }
        for (TaskItem task : byId(tasks.findByUser_IdAndArchivedFalse(userId), TaskItem::getId)) {
            plan.tasks.put(task.getId(), task);
            plan.add(node(MoveKind.TASK, task.getId(), task.getTitle(), task.getStartDate(), task.getDueDate(),
                    task.getStatus() == WorkStatus.COMPLETED, false), plan.find(MoveKind.STEP, task.getStep().getId()));
        }
        return plan;
    }

    private static DateNode node(MoveKind kind, Long id, String title, @Nullable LocalDate start,
                                 @Nullable LocalDate end, boolean finished, boolean fixedSchedule) {
        return new DateNode(kind, id, title, start, end, finished, fixedSchedule);
    }

    private static <T> List<T> byId(List<T> records, java.util.function.Function<T, Long> id) {
        return records.stream().sorted(java.util.Comparator.comparing(id)).toList();
    }
}
