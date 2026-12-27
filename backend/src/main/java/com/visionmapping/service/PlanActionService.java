package com.visionmapping.service;

import com.visionmapping.dto.request.HelperActionRequest;
import com.visionmapping.dto.request.PlanActionRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.Review;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.FollowUpRecorder;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V38.10: makes the task or step that acts on a partner or a message, and
 * links it. The person chooses where it goes: a task on a step, a step in a
 * goal (just before the step the partner or message is about, when that step
 * is in the goal; otherwise last). Their status then follows the action
 * ({@link com.visionmapping.service.support.PlanActionSync}).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class PlanActionService {

    static final String ARCHIVED = "Restore it first, then add an action.";
    static final String ALREADY = "It already has an open action: %s. Add the next one when it is done.";
    static final String CLOSED = "This obstacle is closed, so it needs no new action.";
    static final String CHOOSE_STEP = "Choose the step this task goes on.";
    static final String CHOOSE_GOAL = "Choose the goal this step joins.";
    static final String ARCHIVED_PLACE = "That step or goal is archived. Choose another.";
    private static final int MAX_DESCRIPTION = 3000;

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final TaskItemService taskItemService;
    private final GapStepService gapStepService;
    private final FollowUpRecorder followUps;
    private final ObstacleRepository obstacleRepository;

    public PartnerResponse createForPartner(Long partnerId, PlanActionRequest request) {
        Partner partner = lookup.partner(partnerId);
        requireOpen(partner.isArchived(), partner.hasOpenAction(), partner.getActionTask(), partner.getActionStep());
        followUps.requireRoom(FollowUpSourceType.PARTNER, partner.getId(), null);
        VisionStep about = partner.getRelatedTask() != null ? partner.getRelatedTask().getStep() : partner.getRelatedStep();
        Created created = create(request, about, clip("Acts on partner " + partner.getName() + "."));
        partner.linkAction(created.task(), created.step());
        followUps.record(FollowUpSourceType.PARTNER, partner.getId(), null, created.task(), created.step(), partner.getStatus().name());
        return mapper.toResponse(partner);
    }

    public CommunicationMessageResponse createForMessage(Long messageId, PlanActionRequest request) {
        CommunicationMessage message = lookup.communicationMessage(messageId);
        requireOpen(message.isArchived(), message.hasOpenAction(), message.getActionTask(), message.getActionStep());
        followUps.requireRoom(FollowUpSourceType.MESSAGE, message.getId(), null);
        VisionStep about = message.getRelatedTask() == null ? null : message.getRelatedTask().getStep();
        String subject = message.getSubject() == null || message.getSubject().isBlank() ? "" : " \"" + message.getSubject().strip() + "\"";
        String to = message.getPartner() == null ? "" : " to " + message.getPartner().getName();
        Created created = create(request, about, clip("Acts on the message" + subject + to + "."));
        message.linkAction(created.task(), created.step());
        followUps.record(FollowUpSourceType.MESSAGE, message.getId(), null, created.task(), created.step(), message.getStatus().name());
        return mapper.toResponse(message);
    }

    /**
     * V42 (D-42-4, D-42-5): a task or step that acts on the obstacle itself. With
     * no place given, a task goes on the obstacle's step (its task's step) and a
     * step joins that step's goal, just before it. Adding it moves an Open
     * obstacle to In Progress; completing it never resolves the obstacle.
     */
    public ObstacleResponse createForObstacle(Long obstacleId, PlanActionRequest request) {
        Obstacle obstacle = lookup.obstacle(obstacleId);
        if (obstacle.getStatus() == ObstacleStatus.RESOLVED || obstacle.getStatus() == ObstacleStatus.ACCEPTED) {
            throw new BusinessRuleException(CLOSED);
        }
        requireOpen(obstacle.isArchived(), obstacle.hasOpenAction(), obstacle.getActionTask(), obstacle.getActionStep());
        followUps.requireRoom(FollowUpSourceType.OBSTACLE, obstacle.getId(), null);
        VisionStep anchor = obstacle.getRelatedTask() != null ? obstacle.getRelatedTask().getStep() : obstacle.getRelatedStep();
        VisionStep liveAnchor = anchor == null || anchor.isArchived() ? null : anchor;
        Long stepId = request.stepId() != null ? request.stepId() : liveAnchor == null ? null : liveAnchor.getId();
        Long goalId = request.goalId() != null ? request.goalId()
                : liveAnchor != null ? liveAnchor.getGoal().getId()
                : obstacle.getRelatedGoal() == null ? null : obstacle.getRelatedGoal().getId();
        PlanActionRequest placed = new PlanActionRequest(request.kind(), request.title(), request.owner(), request.priority(),
                request.date(), stepId, goalId);
        String statusBefore = obstacle.getStatus().name();
        Created created = create(placed, liveAnchor, clip("Acts on the obstacle \"" + obstacle.getTitle() + "\"."));
        obstacle.linkAction(created.task(), created.step());
        if (obstacle.getStatus() == ObstacleStatus.OPEN) {
            obstacle.setStatus(ObstacleStatus.IN_PROGRESS);
        }
        followUps.record(FollowUpSourceType.OBSTACLE, obstacle.getId(), null, created.task(), created.step(), statusBefore);
        return mapper.toResponse(obstacleRepository.save(obstacle));
    }

    /**
     * V108 (FR-108-02, BR-108-1): a task or step from one line of a review's next
     * actions. The review itself never changes; the line is kept with the action.
     */
    public void createForReview(Long reviewId, PlanActionRequest request, @Nullable String line) {
        Review review = lookup.review(reviewId);
        requireOpen(review.isArchived(), false, null, null);
        followUps.requireRoom(FollowUpSourceType.REVIEW, review.getId(), null);
        Created created = create(request, null, null);
        followUps.record(FollowUpSourceType.REVIEW, review.getId(), null, created.task(), created.step(), null,
                line == null || line.isBlank() ? request.title().strip() : line.strip());
    }

    private record Created(@Nullable TaskItem task, @Nullable VisionStep step) {
    }

    private Created create(PlanActionRequest request, @Nullable VisionStep about, @Nullable String description) {
        if (request.kind() == HelperActionRequest.Kind.TASK) {
            if (request.stepId() == null) {
                throw new BusinessRuleException(CHOOSE_STEP);
            }
            VisionStep step = lookup.step(request.stepId());
            if (step.isArchived()) {
                throw new BusinessRuleException(ARCHIVED_PLACE);
            }
            Long taskId = taskItemService.createTask(new TaskItemRequest(step.getId(), request.title().strip(), description,
                    request.owner().strip(), request.priority(), null, null, request.date(), WorkStatus.NOT_STARTED,
                    BigDecimal.ZERO, null, null, null, null, null)).id();
            return new Created(lookup.task(taskId), null);
        }
        if (request.goalId() == null) {
            throw new BusinessRuleException(CHOOSE_GOAL);
        }
        Goal goal = lookup.goal(request.goalId());
        if (goal.isArchived()) {
            throw new BusinessRuleException(ARCHIVED_PLACE);
        }
        VisionStep before = about != null && !about.isArchived() && about.getGoal().getId().equals(goal.getId()) ? about : null;
        return new Created(null, gapStepService.createHelperStep(goal, before, request.title(), description, request.owner(),
                request.priority(), request.date()));
    }

    private static void requireOpen(boolean archived, boolean hasLiveAction, @Nullable TaskItem task, @Nullable VisionStep step) {
        if (archived) {
            throw new BusinessRuleException(ARCHIVED);
        }
        if (hasLiveAction) {
            String title = task != null && !task.isArchived() ? task.getTitle() : step.getTitle();
            throw new BusinessRuleException(ALREADY.formatted(title));
        }
    }

    private static String clip(String text) {
        return text.length() > MAX_DESCRIPTION ? text.substring(0, MAX_DESCRIPTION) : text;
    }
}
