package com.visionmapping.service;

import com.visionmapping.dto.request.HelperActionRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.FollowUpRecorder;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V38.9: makes the task or step that acts on one helper of an obstacle, and
 * links it to that help. A task goes on the step the obstacle sits on; a step
 * goes in the same goal, just before the step the obstacle blocks. Adding it
 * moves a To ask help status to Asked; from then on the help status follows
 * the action ({@link com.visionmapping.service.support.PlanActionSync}).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class HelperActionService {

    static final String NOT_ON_OBSTACLE = "This helper is not on this obstacle. Save the obstacle with the helper first.";
    static final String CLOSED = "This obstacle is closed, so it needs no new action.";
    static final String NEEDS_STEP = "Put this obstacle on a step first, so the action has a place in your plan.";
    static final String ALREADY = "This helper already has an open action: %s. Add the next one when it is done.";
    private static final int MAX_DESCRIPTION = 3000;

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final TaskItemService taskItemService;
    private final GapStepService gapStepService;
    private final FollowUpRecorder followUps;

    public ObstacleResponse createAction(Long obstacleId, Long helperId, HelperActionRequest request) {
        Obstacle obstacle = lookup.obstacle(obstacleId);
        ObstacleHelper link = obstacle.getHelperLinks().stream()
                .filter(candidate -> candidate.getHelper().getId().equals(helperId))
                .findFirst()
                .orElseThrow(() -> new BusinessRuleException(NOT_ON_OBSTACLE));
        if (obstacle.getStatus() == ObstacleStatus.RESOLVED || obstacle.getStatus() == ObstacleStatus.ACCEPTED) {
            throw new BusinessRuleException(CLOSED);
        }
        // V42 (D-42-3): a second action is allowed once the first is done or archived.
        if (link.hasOpenAction()) {
            String title = link.getActionTask() != null && !link.getActionTask().isArchived()
                    ? link.getActionTask().getTitle() : link.getActionStep().getTitle();
            throw new BusinessRuleException(ALREADY.formatted(title));
        }
        followUps.requireRoom(FollowUpSourceType.OBSTACLE_HELPER, helperId, obstacleId);
        String statusBefore = link.getHelpStatus().name();
        VisionStep anchor = liveAnchorStep(obstacle);
        String description = description(obstacle, link);
        if (request.kind() == HelperActionRequest.Kind.TASK) {
            if (anchor == null) {
                throw new BusinessRuleException(NEEDS_STEP);
            }
            Long taskId = taskItemService.createTask(new TaskItemRequest(anchor.getId(), request.title().strip(), description,
                    request.owner().strip(), request.priority(), null, null, request.date(), WorkStatus.NOT_STARTED,
                    BigDecimal.ZERO, null, null, null, null, null)).id();
            TaskItem task = lookup.task(taskId);
            link.setActionTask(task);
            link.setActionStep(null);
        } else {
            Goal goal = anchor != null ? anchor.getGoal() : obstacle.getRelatedGoal();
            if (goal == null || goal.isArchived()) {
                throw new BusinessRuleException(NEEDS_STEP);
            }
            VisionStep step = gapStepService.createHelperStep(goal, anchor, request.title(), description, request.owner(),
                    request.priority(), request.date());
            link.setActionStep(step);
            link.setActionTask(null);
        }
        if (link.getHelpStatus() == HelpStatus.TO_ASK) {
            link.setHelpStatus(HelpStatus.ASKED);
        }
        link.setActionStatusSeen(WorkStatus.NOT_STARTED);
        followUps.record(FollowUpSourceType.OBSTACLE_HELPER, helperId, obstacleId, link.getActionTask(), link.getActionStep(), statusBefore);
        return mapper.toResponse(obstacle);
    }

    /** The unarchived step the obstacle sits on: its own step, or its task's step. */
    @Nullable
    private static VisionStep liveAnchorStep(Obstacle obstacle) {
        VisionStep step = obstacle.getRelatedTask() != null ? obstacle.getRelatedTask().getStep() : obstacle.getRelatedStep();
        return step == null || step.isArchived() ? null : step;
    }

    private static String description(Obstacle obstacle, ObstacleHelper link) {
        String code = link.getHelper().getReferenceCode();
        String text = "Acts on helper " + link.getHelper().getName()
                + (code == null || code.isBlank() ? "" : " (" + code.strip() + ")")
                + " for the obstacle \"" + obstacle.getTitle() + "\".";
        return text.length() > MAX_DESCRIPTION ? text.substring(0, MAX_DESCRIPTION) : text;
    }
}
