package com.visionmapping.service.support;

import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import java.util.Comparator;
import java.util.List;

/**
 * V115 (FR-115-04): the place after the last item of a parent. Older goals and tasks have no place number and stand
 * after those that have one, so they get theirs first; the order that is shown does not change.
 */
public final class SiblingPlaces {

    private SiblingPlaces() {
    }

    public static int endOfDream(GoalRepository goals, Dream dream) {
        Long userId = dream.getUser().getId();
        int last = goals.lastSortOrder(dream.getId(), userId);
        List<Goal> unplaced = goals.findByDream_IdAndUser_IdAndArchivedFalse(dream.getId(), userId).stream()
                .filter(goal -> goal.getSortOrder() == null).sorted(Comparator.comparing(Goal::getId)).toList();
        for (Goal goal : unplaced) {
            last++;
            goal.setSortOrder(last);
        }
        return last + 1;
    }

    public static int endOfGoal(VisionStepRepository steps, Goal goal) {
        return steps.lastSequenceNumber(goal.getId(), goal.getUser().getId()) + 1;
    }

    public static int endOfStep(TaskItemRepository tasks, VisionStep step) {
        Long userId = step.getUser().getId();
        int last = tasks.lastSortOrder(step.getId(), userId);
        List<TaskItem> unplaced = tasks.findByStep_IdAndUser_IdAndArchivedFalse(step.getId(), userId).stream()
                .filter(task -> task.getSortOrder() == null).sorted(Comparator.comparing(TaskItem::getId)).toList();
        for (TaskItem task : unplaced) {
            last++;
            task.setSortOrder(last);
        }
        return last + 1;
    }
}
