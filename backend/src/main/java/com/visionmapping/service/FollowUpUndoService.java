package com.visionmapping.service;

import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.FollowUpActionRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.PermanentDeleteCascade;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V44 (FR-08) — Undo a conversion. The app offers it in the flag right after
 * converting; the server accepts it for {@value #WINDOW_MINUTES} minutes, and
 * only for the source's newest action while its task or step is untouched
 * (Not started, not archived). Undo deletes the task or step and its link, puts
 * the source's previous action back as its current one, and restores the
 * source's status from before the conversion. One transaction (NFR-06).
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class FollowUpUndoService {

    static final long WINDOW_MINUTES = 2;
    static final String TOO_LATE = "It is too late to undo this. Archive the task instead.";
    static final String CHANGED = "This action has already been worked on, so it cannot be undone. Archive it instead.";
    static final String NOT_LATEST = "Only the newest action can be undone.";

    private final EntityLookup lookup;
    private final FollowUpActionRepository repository;
    private final PermanentDeleteCascade permanentDelete;
    private final Clock clock;
    private final com.visionmapping.service.support.FollowUpAudit audit;

    public void undo(Long followUpId) {
        FollowUpAction row = repository.findById(followUpId)
                .filter(found -> found.getUser().getId().equals(lookup.userId()))
                .orElseThrow(() -> new ResourceNotFoundException("Follow-up " + followUpId + " was not found."));
        if (Duration.between(row.getCreatedAt(), Instant.now(clock)).toMinutes() >= WINDOW_MINUTES) {
            throw new BusinessRuleException(TOO_LATE);
        }
        TaskItem task = row.getTask();
        VisionStep step = row.getStep();
        WorkStatus status = task != null ? task.getStatus() : step != null ? step.getStatus() : null;
        boolean archived = task != null ? task.isArchived() : step == null || step.isArchived();
        if (status != WorkStatus.NOT_STARTED || archived) {
            throw new BusinessRuleException(CHANGED);
        }
        List<FollowUpAction> history = repository.findForSource(lookup.userId(), row.getSourceType(), row.getSourceId(), row.getParentId());
        // V108: the lines of a review stand on their own, so any of its new actions can be undone, not only the newest.
        boolean ownLine = row.getSourceType() == FollowUpSourceType.REVIEW;
        if (!ownLine && !history.get(history.size() - 1).getId().equals(row.getId())) {
            throw new BusinessRuleException(NOT_LATEST);
        }
        FollowUpAction previous = history.size() > 1 ? history.get(history.size() - 2) : null;
        restoreSource(row, previous);
        audit.record(row, com.visionmapping.entity.enums.FollowUpEventType.UNDONE);
        repository.delete(row);
        repository.flush();
        if (task != null) {
            permanentDelete.deleteTask(task);
        } else {
            permanentDelete.deleteStep(step);
        }
    }

    /** Puts the previous action back as the source's current one, and its status from before. */
    private void restoreSource(FollowUpAction row, @Nullable FollowUpAction previous) {
        TaskItem task = previous == null ? null : previous.getTask();
        VisionStep step = previous == null ? null : previous.getStep();
        WorkStatus seen = task != null ? task.getStatus() : step != null ? step.getStatus() : null;
        String before = row.getPreviousStatus();
        FollowUpSourceType type = row.getSourceType();
        switch (type) {
            case OBSTACLE -> {
                Obstacle obstacle = lookup.obstacle(row.getSourceId());
                obstacle.linkAction(task, step);
                obstacle.noteActionStatus(seen);
                if (before != null) {
                    obstacle.setStatus(ObstacleStatus.valueOf(before));
                }
            }
            case PARTNER -> {
                Partner partner = lookup.partner(row.getSourceId());
                partner.linkAction(task, step);
                partner.noteActionStatus(seen);
                if (before != null) {
                    partner.setStatus(PartnerStatus.valueOf(before));
                }
            }
            case MESSAGE -> {
                CommunicationMessage message = lookup.communicationMessage(row.getSourceId());
                message.linkAction(task, step);
                message.noteActionStatus(seen);
                if (before != null) {
                    message.setStatus(CommunicationStatus.valueOf(before));
                }
            }
            case OBSTACLE_HELPER -> {
                Obstacle obstacle = lookup.obstacle(row.getParentId());
                ObstacleHelper link = obstacle.getHelperLinks().stream()
                        .filter(candidate -> candidate.getHelper().getId().equals(row.getSourceId()))
                        .findFirst()
                        .orElse(null);
                if (link != null) {
                    link.setActionTask(task);
                    link.setActionStep(step);
                    link.setActionStatusSeen(seen);
                    if (before != null) {
                        link.setHelpStatus(HelpStatus.valueOf(before));
                    }
                }
            }
            case REVIEW -> {
                // V108 (BR-108-2): the review is as it was written; there is nothing to put back.
            }
            case CONTACT_POINT -> {
                // Agreed points are made with their contact log; their tasks are archived, not undone.
                throw new BusinessRuleException(CHANGED);
            }
        }
    }
}
