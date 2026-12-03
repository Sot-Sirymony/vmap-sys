package com.visionmapping.service;

import com.visionmapping.dto.request.HelperActionRequest;
import com.visionmapping.dto.request.PlanActionRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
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
    static final String ALREADY = "It already has an action: %s.";
    static final String CHOOSE_STEP = "Choose the step this task goes on.";
    static final String CHOOSE_GOAL = "Choose the goal this step joins.";
    static final String ARCHIVED_PLACE = "That step or goal is archived. Choose another.";
    private static final int MAX_DESCRIPTION = 3000;

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final TaskItemService taskItemService;
    private final GapStepService gapStepService;

    public PartnerResponse createForPartner(Long partnerId, PlanActionRequest request) {
        Partner partner = lookup.partner(partnerId);
        requireOpen(partner.isArchived(), partner.hasLiveAction(), partner.getActionTask(), partner.getActionStep());
        VisionStep about = partner.getRelatedTask() != null ? partner.getRelatedTask().getStep() : partner.getRelatedStep();
        Created created = create(request, about, clip("Acts on partner " + partner.getName() + "."));
        partner.linkAction(created.task(), created.step());
        return mapper.toResponse(partner);
    }

    public CommunicationMessageResponse createForMessage(Long messageId, PlanActionRequest request) {
        CommunicationMessage message = lookup.communicationMessage(messageId);
        requireOpen(message.isArchived(), message.hasLiveAction(), message.getActionTask(), message.getActionStep());
        VisionStep about = message.getRelatedTask() == null ? null : message.getRelatedTask().getStep();
        String subject = message.getSubject() == null || message.getSubject().isBlank() ? "" : " \"" + message.getSubject().strip() + "\"";
        String to = message.getPartner() == null ? "" : " to " + message.getPartner().getName();
        Created created = create(request, about, clip("Acts on the message" + subject + to + "."));
        message.linkAction(created.task(), created.step());
        return mapper.toResponse(message);
    }

    private record Created(@Nullable TaskItem task, @Nullable VisionStep step) {
    }

    private Created create(PlanActionRequest request, @Nullable VisionStep about, String description) {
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
