package com.visionmapping.service;

import com.visionmapping.dto.response.HiddenByResponse;
import com.visionmapping.dto.response.VisibilityResponse;
import com.visionmapping.entity.HideableEntity;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionAreaRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V102.1: show and hide one plan record. Only that record is written (FR-102.1-08),
 * and nothing about its work changes (BR-102.1-1).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class VisibilityService {

    private final EntityLookup lookup;
    private final VisionAreaRepository visionAreaRepository;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;

    public VisibilityResponse setHidden(ArchivedKind kind, Long id, boolean hidden) {
        HideableEntity record = find(kind, id);
        if (record.isArchived()) {
            throw new BusinessRuleException("Restore this record before you show or hide it.");
        }
        Long userId = lookup.userId();
        switch (kind) {
            case VISION_AREA -> visionAreaRepository.setHidden(id, userId, hidden);
            case DREAM -> dreamRepository.setHidden(id, userId, hidden);
            case GOAL -> goalRepository.setHidden(id, userId, hidden);
            case STEP -> visionStepRepository.setHidden(id, userId, hidden);
            case TASK -> taskItemRepository.setHidden(id, userId, hidden);
            default -> throw new IllegalArgumentException("Not a record that can be hidden: " + kind);
        }
        // The update cleared the loaded records, so this reads the new setting.
        HideableEntity saved = find(kind, id);
        HideableEntity by = saved.hiddenBy();
        Counts below = new Counts();
        count(kind, id, userId, below);
        return new VisibilityResponse(saved.isHidden(),
                by == null ? null : new HiddenByResponse(by.hideableKind(), by.getId(), by.getCode(), by.visibleName()),
                below.dreams, below.goals, below.steps, below.tasks);
    }

    private HideableEntity find(ArchivedKind kind, Long id) {
        return switch (kind) {
            case VISION_AREA -> lookup.visionArea(id);
            case DREAM -> lookup.dream(id);
            case GOAL -> lookup.goal(id);
            case STEP -> lookup.step(id);
            case TASK -> lookup.task(id);
            default -> throw new IllegalArgumentException("Not a record that can be hidden: " + kind);
        };
    }

    private static final class Counts {
        private long dreams;
        private long goals;
        private long steps;
        private long tasks;
    }

    /** What follows the record: live records under it, except those hidden on their own and what is under them. */
    private void count(ArchivedKind kind, Long id, Long userId, Counts counts) {
        switch (kind) {
            case VISION_AREA -> follows(dreamRepository.findByVisionArea_IdAndUser_IdAndArchivedFalse(id, userId)).forEach(dream -> {
                counts.dreams++;
                count(ArchivedKind.DREAM, dream.getId(), userId, counts);
            });
            case DREAM -> follows(goalRepository.findByDream_IdAndUser_IdAndArchivedFalse(id, userId)).forEach(goal -> {
                counts.goals++;
                count(ArchivedKind.GOAL, goal.getId(), userId, counts);
            });
            case GOAL -> follows(visionStepRepository.findByGoal_IdAndUser_IdAndArchivedFalse(id, userId)).forEach(step -> {
                counts.steps++;
                count(ArchivedKind.STEP, step.getId(), userId, counts);
            });
            case STEP -> counts.tasks += follows(taskItemRepository.findByStep_IdAndUser_IdAndArchivedFalse(id, userId)).size();
            default -> { }
        }
    }

    private static <T extends HideableEntity> List<T> follows(List<T> children) {
        return children.stream().filter(child -> !child.isHidden()).toList();
    }
}
