package com.visionmapping.service.support;

import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

/**
 * The statuses that follow a task or step made to act on them. Each changes
 * only when its action's status changes, so a status set by hand stays until
 * the action moves again. Called by {@link ProgressCalculator}, which runs
 * after every change to a task or step.
 *
 * <ul>
 *   <li>V38.9, a helper on an obstacle: In progress → Helping, Completed → Done, anything else → Asked.
 *       V38.12: when the helper stands for a partner, that partner follows the same action as a partner
 *       action would (below), so one task for a person moves both.</li>
 *   <li>V38.10, a partner: In progress → Contacted (from To Contact); Completed → Active (from To Contact,
 *       Contacted or Waiting). Agreed, Declined and Completed are left alone.</li>
 *   <li>V38.10, a message: Completed → Sent (from Draft) or Followed Up (from Sent). Replied and Closed
 *       depend on the partner, so they are left alone.</li>
 *   <li>V42 (D-42-4), an obstacle: In progress → In Progress (from Open). Completed resolves nothing: only
 *       the participant knows whether the obstacle is gone, so the app suggests Resolve instead.</li>
 * </ul>
 */
@Component
@RequiredArgsConstructor
public class PlanActionSync {

    private static final Set<PartnerStatus> BECOME_ACTIVE = EnumSet.of(PartnerStatus.TO_CONTACT, PartnerStatus.CONTACTED,
            PartnerStatus.WAITING);

    private final ObstacleHelperRepository linkRepository;
    private final PartnerRepository partnerRepository;
    private final CommunicationMessageRepository messageRepository;
    private final ObstacleRepository obstacleRepository;

    /** Everything acted on by this step or one of its tasks. */
    public void afterStepChanged(Long stepId) {
        linkRepository.findActedOnFromStep(stepId).forEach(PlanActionSync::applyToHelper);
        partnerRepository.findActedOnFromStep(stepId).forEach(PlanActionSync::applyToPartner);
        messageRepository.findActedOnFromStep(stepId).forEach(PlanActionSync::applyToMessage);
        obstacleRepository.findActedOnFromStep(stepId).forEach(PlanActionSync::applyToObstacle);
    }

    /** Everything acted on by a step of this goal (a step's own status changes reach here). */
    public void afterGoalChanged(Long goalId) {
        linkRepository.findActedOnByStepsOfGoal(goalId).forEach(PlanActionSync::applyToHelper);
        partnerRepository.findActedOnByStepsOfGoal(goalId).forEach(PlanActionSync::applyToPartner);
        messageRepository.findActedOnByStepsOfGoal(goalId).forEach(PlanActionSync::applyToMessage);
        obstacleRepository.findActedOnByStepsOfGoal(goalId).forEach(PlanActionSync::applyToObstacle);
    }

    /** V42 (D-42-4): the obstacle status after its action reached {@code actionStatus}. */
    public static ObstacleStatus obstacleStatusFor(ObstacleStatus current, WorkStatus actionStatus) {
        return actionStatus == WorkStatus.IN_PROGRESS && current == ObstacleStatus.OPEN ? ObstacleStatus.IN_PROGRESS : current;
    }

    /** The help status an action's status stands for. */
    public static HelpStatus helpStatusFor(WorkStatus actionStatus) {
        return switch (actionStatus) {
            case COMPLETED -> HelpStatus.DONE;
            case IN_PROGRESS -> HelpStatus.HELPING;
            default -> HelpStatus.ASKED;
        };
    }

    /** The partner status after its action reached {@code actionStatus}, or the same status when nothing follows. */
    public static PartnerStatus partnerStatusFor(PartnerStatus current, WorkStatus actionStatus) {
        if (actionStatus == WorkStatus.IN_PROGRESS && current == PartnerStatus.TO_CONTACT) {
            return PartnerStatus.CONTACTED;
        }
        if (actionStatus == WorkStatus.COMPLETED && BECOME_ACTIVE.contains(current)) {
            return PartnerStatus.ACTIVE;
        }
        return current;
    }

    /** The message status after its action reached {@code actionStatus}, or the same status when nothing follows. */
    public static CommunicationStatus messageStatusFor(CommunicationStatus current, WorkStatus actionStatus) {
        if (actionStatus != WorkStatus.COMPLETED) {
            return current;
        }
        return switch (current) {
            case DRAFT -> CommunicationStatus.SENT;
            case SENT -> CommunicationStatus.FOLLOWED_UP;
            default -> current;
        };
    }

    private static void applyToHelper(ObstacleHelper link) {
        WorkStatus status = liveStatus(link.getActionTask(), link.getActionStep());
        if (status != null && status != link.getActionStatusSeen()) {
            link.setHelpStatus(helpStatusFor(status));
            link.setActionStatusSeen(status);
            // V38.12: the partner this helper stands for moves too; an archived partner is left alone.
            Partner partner = link.getHelper().getPartner();
            if (partner != null && !partner.isArchived()) {
                partner.setStatus(partnerStatusFor(partner.getStatus(), status));
            }
        }
    }

    private static void applyToPartner(Partner partner) {
        WorkStatus status = liveStatus(partner.getActionTask(), partner.getActionStep());
        if (status != null && status != partner.getActionStatusSeen()) {
            partner.setStatus(partnerStatusFor(partner.getStatus(), status));
            partner.noteActionStatus(status);
        }
    }

    private static void applyToMessage(CommunicationMessage message) {
        WorkStatus status = liveStatus(message.getActionTask(), message.getActionStep());
        if (status != null && status != message.getActionStatusSeen()) {
            message.setStatus(messageStatusFor(message.getStatus(), status));
            message.noteActionStatus(status);
        }
    }

    private static void applyToObstacle(Obstacle obstacle) {
        WorkStatus status = liveStatus(obstacle.getActionTask(), obstacle.getActionStep());
        if (status != null && status != obstacle.getActionStatusSeen() && !obstacle.isArchived()) {
            obstacle.setStatus(obstacleStatusFor(obstacle.getStatus(), status));
            obstacle.noteActionStatus(status);
        }
    }

    /** The status of the live (unarchived) task or step, or null when there is none. */
    @Nullable
    private static WorkStatus liveStatus(@Nullable TaskItem task, @Nullable VisionStep step) {
        if (task != null && !task.isArchived()) {
            return task.getStatus();
        }
        if (step != null && !step.isArchived()) {
            return step.getStatus();
        }
        return null;
    }
}
