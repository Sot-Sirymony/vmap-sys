package com.visionmapping.service.support;

import com.visionmapping.dto.response.ArchiveImpactResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.IdealPartnerProfileRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Keeps the archive flag consistent down the hierarchy. Archiving a record
 * archives everything beneath it, as one group that {@link ArchiveRestorer}
 * brings back together (V102).
 * The impact counts report only what a fresh archive would newly hide, so the
 * confirmation dialog never over-counts already-archived descendants.
 */
@Component
@RequiredArgsConstructor
public class ArchiveCascade {

    private final EntityLookup lookup;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final IdealPartnerProfileRepository idealPartnerProfileRepository;

    // --- Down-cascade: archiving a parent archives its descendants -----------
    // V102 (FR-102-01): each action makes one group; what is archived already keeps its own mark and reason.

    public void archiveVisionArea(VisionArea area) {
        String group = ArchiveGroupMark.newFor(area);
        area.archive(group);
        for (Dream dream : dreamRepository.findByVisionArea_IdAndUser_Id(area.getId(), lookup.userId())) {
            archiveDream(dream, null, group);
        }
    }

    /** V29 D-29-3: the reason goes to every descendant newly archived; an already archived one keeps its own. */
    public void archiveDream(Dream dream, @Nullable String reason) {
        archiveDream(dream, reason, ArchiveGroupMark.newFor(dream));
    }

    public void archiveGoal(Goal goal, @Nullable String reason) {
        archiveGoal(goal, reason, ArchiveGroupMark.newFor(goal));
    }

    /** V102 (FR-102-26): the partner the step created joins the group when it is archived with the step. */
    public void archiveStep(VisionStep step, @Nullable String reason, boolean withCreatedPartner) {
        String group = ArchiveGroupMark.newFor(step);
        if (withCreatedPartner && step.getCreatedPartner() != null) {
            step.getCreatedPartner().archive(group);
        }
        archiveStep(step, reason, group);
    }

    public void archiveTask(TaskItem task, @Nullable String reason) {
        task.archive(reason, ArchiveGroupMark.newFor(task));
    }

    private void archiveDream(Dream dream, @Nullable String reason, String group) {
        dream.archive(reason, group);
        for (Goal goal : goalRepository.findByDream_IdAndUser_Id(dream.getId(), lookup.userId())) {
            archiveGoal(goal, reason, group);
        }
    }

    private void archiveGoal(Goal goal, @Nullable String reason, String group) {
        goal.archive(reason, group);
        for (VisionStep step : visionStepRepository.findByGoal_IdAndUser_Id(goal.getId(), lookup.userId())) {
            archiveStep(step, reason, group);
        }
    }

    private void archiveStep(VisionStep step, @Nullable String reason, String group) {
        step.archive(reason, group);
        for (TaskItem task : taskItemRepository.findByStep_IdAndUser_Id(step.getId(), lookup.userId())) {
            task.archive(reason, group);
        }
        // BR-13: the step's ideal partner profile is archived with it.
        setProfileArchived(step.getId(), true);
    }

    /** BR-13: a step's ideal partner profile follows the step's archived flag. */
    public void setProfileArchived(Long stepId, boolean archived) {
        idealPartnerProfileRepository.findByStep_IdAndUser_Id(stepId, lookup.userId())
                .ifPresent(profile -> profile.setArchived(archived));
    }

    // --- Impact: how many not-yet-archived descendants a cascade would hide --

    public ArchiveImpactResponse impactOfVisionArea(VisionArea area) {
        long dreams = 0;
        long goals = 0;
        long steps = 0;
        long tasks = 0;
        for (Dream dream : dreamRepository.findByVisionArea_IdAndUser_Id(area.getId(), lookup.userId())) {
            if (!dream.isArchived()) {
                dreams++;
            }
            ArchiveImpactResponse below = impactOfDream(dream);
            goals += below.goals();
            steps += below.steps();
            tasks += below.tasks();
        }
        return new ArchiveImpactResponse(dreams, goals, steps, tasks);
    }

    public ArchiveImpactResponse impactOfDream(Dream dream) {
        long goals = 0;
        long steps = 0;
        long tasks = 0;
        for (Goal goal : goalRepository.findByDream_IdAndUser_Id(dream.getId(), lookup.userId())) {
            if (!goal.isArchived()) {
                goals++;
            }
            ArchiveImpactResponse below = impactOfGoal(goal);
            steps += below.steps();
            tasks += below.tasks();
        }
        return new ArchiveImpactResponse(0, goals, steps, tasks);
    }

    public ArchiveImpactResponse impactOfGoal(Goal goal) {
        long steps = 0;
        long tasks = 0;
        for (VisionStep step : visionStepRepository.findByGoal_IdAndUser_Id(goal.getId(), lookup.userId())) {
            if (!step.isArchived()) {
                steps++;
            }
            tasks += impactOfStep(step).tasks();
        }
        return new ArchiveImpactResponse(0, 0, steps, tasks);
    }

    public ArchiveImpactResponse impactOfStep(VisionStep step) {
        long tasks = taskItemRepository.findByStep_IdAndUser_Id(step.getId(), lookup.userId()).stream()
                .filter(task -> !task.isArchived())
                .count();
        return new ArchiveImpactResponse(0, 0, 0, tasks);
    }
}
