package com.visionmapping.service.support;

import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.ObstacleHelperRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

/**
 * V38.9: a helper's help status follows the task or step made to act on it:
 * In progress means Helping, Completed means Done, anything else Asked. It
 * changes only when the action's status changes, so a help status set by hand
 * stays until the action moves again. Called by {@link ProgressCalculator},
 * which runs after every change to a task or step.
 */
@Component
@RequiredArgsConstructor
public class HelperActionSync {

    private final ObstacleHelperRepository linkRepository;

    /** The links acted on by this step or one of its tasks. */
    public void afterStepChanged(Long stepId) {
        apply(linkRepository.findActedOnFromStep(stepId));
    }

    /** The links acted on by a step of this goal (a step's own status changes reach here). */
    public void afterGoalChanged(Long goalId) {
        apply(linkRepository.findActedOnByStepsOfGoal(goalId));
    }

    /** The help status an action's status stands for. */
    public static HelpStatus helpStatusFor(WorkStatus actionStatus) {
        return switch (actionStatus) {
            case COMPLETED -> HelpStatus.DONE;
            case IN_PROGRESS -> HelpStatus.HELPING;
            default -> HelpStatus.ASKED;
        };
    }

    private static void apply(List<ObstacleHelper> links) {
        for (ObstacleHelper link : links) {
            WorkStatus status = actionStatus(link);
            if (status != null && status != link.getActionStatusSeen()) {
                link.setHelpStatus(helpStatusFor(status));
                link.setActionStatusSeen(status);
            }
        }
    }

    @Nullable
    private static WorkStatus actionStatus(ObstacleHelper link) {
        if (link.getActionTask() != null && !link.getActionTask().isArchived()) {
            return link.getActionTask().getStatus();
        }
        if (link.getActionStep() != null && !link.getActionStep().isArchived()) {
            return link.getActionStep().getStatus();
        }
        return null;
    }
}
