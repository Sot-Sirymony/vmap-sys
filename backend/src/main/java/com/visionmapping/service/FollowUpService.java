package com.visionmapping.service;

import com.visionmapping.dto.request.FollowUpRequest;
import com.visionmapping.dto.request.HelperActionRequest;
import com.visionmapping.dto.request.PlanActionRequest;
import com.visionmapping.dto.response.FollowUpResponse;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.FollowUpActionRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V42 — follow-up actions for any source (D-42-1). Making an action is done by
 * the source's own service ({@link PlanActionService}, {@link HelperActionService}),
 * which keeps every V38 rule; this service routes a request to it and lists
 * the actions with labels, newest first. Everything is the caller's own
 * (rule 13): another user's source is "not found".
 */
@Service
@Transactional
@RequiredArgsConstructor
public class FollowUpService {

    static final String NEEDS_OBSTACLE = "Say which obstacle this helper is on.";

    private final EntityLookup lookup;
    private final FollowUpActionRepository repository;
    private final PlanActionService planActionService;
    private final HelperActionService helperActionService;
    private final ObstacleRepository obstacleRepository;
    private final HelperRepository helperRepository;
    private final PartnerRepository partnerRepository;
    private final CommunicationMessageRepository messageRepository;

    /** FU-FR-03: makes the task or step through the source's own service and returns the new follow-up. */
    public FollowUpResponse create(FollowUpRequest request) {
        PlanActionRequest plan = new PlanActionRequest(request.kind(), request.title(), request.owner(), request.priority(),
                request.date(), request.stepId(), request.goalId());
        Long parentId = null;
        switch (request.sourceType()) {
            case OBSTACLE -> planActionService.createForObstacle(request.sourceId(), plan);
            case PARTNER -> planActionService.createForPartner(request.sourceId(), plan);
            case MESSAGE -> planActionService.createForMessage(request.sourceId(), plan);
            case OBSTACLE_HELPER -> {
                if (request.parentId() == null) {
                    throw new BusinessRuleException(NEEDS_OBSTACLE);
                }
                parentId = request.parentId();
                helperActionService.createAction(parentId, request.sourceId(), new HelperActionRequest(request.kind(),
                        request.title(), request.owner(), request.priority(), request.date()));
            }
        }
        List<FollowUpResponse> actions = forSource(request.sourceType(), request.sourceId(), parentId);
        return actions.get(0);
    }

    /** FU-FR-04: one source's follow-up actions, newest first. */
    @Transactional(readOnly = true)
    public List<FollowUpResponse> forSource(FollowUpSourceType type, Long sourceId, @Nullable Long parentId) {
        requireOwnSource(type, sourceId, parentId);
        return describe(repository.findForSource(lookup.userId(), type, sourceId, parentId));
    }

    /** D-42-7: every follow-up action of the caller, newest first, so lists can show "Created from" in one call. */
    @Transactional(readOnly = true)
    public List<FollowUpResponse> all() {
        return describe(repository.findAllForUser(lookup.userId()));
    }

    /** Fails with "not found" unless the source belongs to the caller. */
    private void requireOwnSource(FollowUpSourceType type, Long sourceId, @Nullable Long parentId) {
        switch (type) {
            case OBSTACLE -> lookup.obstacle(sourceId);
            case PARTNER -> lookup.partner(sourceId);
            case MESSAGE -> lookup.communicationMessage(sourceId);
            case OBSTACLE_HELPER -> {
                if (parentId == null) {
                    throw new BusinessRuleException(NEEDS_OBSTACLE);
                }
                lookup.obstacle(parentId);
            }
        }
    }

    /** Labels every row in a few queries (one per source type), newest first. */
    private List<FollowUpResponse> describe(List<FollowUpAction> rows) {
        Map<Long, Obstacle> obstacles = byId(obstacleRepository.findAllById(ids(rows, FollowUpSourceType.OBSTACLE, true)), Obstacle::getId);
        Map<Long, Helper> helpers = byId(helperRepository.findAllById(ids(rows, FollowUpSourceType.OBSTACLE_HELPER, false)), Helper::getId);
        Map<Long, Partner> partners = byId(partnerRepository.findAllById(ids(rows, FollowUpSourceType.PARTNER, false)), Partner::getId);
        Map<Long, CommunicationMessage> messages = byId(messageRepository.findAllById(ids(rows, FollowUpSourceType.MESSAGE, false)),
                CommunicationMessage::getId);
        return rows.stream()
                .filter(row -> row.getTask() != null || row.getStep() != null)
                .sorted(Comparator.comparing(FollowUpAction::getCreatedAt).thenComparing(FollowUpAction::getId).reversed())
                .map(row -> toResponse(row, obstacles, helpers, partners, messages))
                .toList();
    }

    /** The source ids of one type; for helpers, {@code withParents} adds the obstacles too. */
    private static Set<Long> ids(List<FollowUpAction> rows, FollowUpSourceType type, boolean withHelperParents) {
        Set<Long> ids = rows.stream().filter(row -> row.getSourceType() == type).map(FollowUpAction::getSourceId)
                .collect(Collectors.toSet());
        if (withHelperParents) {
            rows.stream().filter(row -> row.getSourceType() == FollowUpSourceType.OBSTACLE_HELPER && row.getParentId() != null)
                    .forEach(row -> ids.add(row.getParentId()));
        }
        return ids;
    }

    private static <T> Map<Long, T> byId(Collection<T> items, Function<T, Long> id) {
        return items.stream().collect(Collectors.toMap(id, Function.identity()));
    }

    private static FollowUpResponse toResponse(FollowUpAction row, Map<Long, Obstacle> obstacles, Map<Long, Helper> helpers,
            Map<Long, Partner> partners, Map<Long, CommunicationMessage> messages) {
        String label;
        boolean sourceArchived;
        switch (row.getSourceType()) {
            case OBSTACLE -> {
                Obstacle obstacle = obstacles.get(row.getSourceId());
                label = obstacle == null ? "" : obstacle.getTitle();
                sourceArchived = obstacle == null || obstacle.isArchived();
            }
            case OBSTACLE_HELPER -> {
                Helper helper = helpers.get(row.getSourceId());
                Obstacle obstacle = obstacles.get(row.getParentId());
                label = (helper == null ? "" : helper.getName()) + (obstacle == null ? "" : " · " + obstacle.getTitle());
                sourceArchived = helper == null || helper.isArchived() || obstacle == null || obstacle.isArchived();
            }
            case PARTNER -> {
                Partner partner = partners.get(row.getSourceId());
                label = partner == null ? "" : partner.getName();
                sourceArchived = partner == null || partner.isArchived();
            }
            default -> {
                CommunicationMessage message = messages.get(row.getSourceId());
                String subject = message == null ? null : message.getSubject();
                label = subject == null || subject.isBlank() ? "(No subject)" : subject.strip();
                sourceArchived = message == null || message.isArchived();
            }
        }
        TaskItem task = row.getTask();
        VisionStep step = row.getStep();
        if (task != null) {
            return new FollowUpResponse(row.getId(), row.getSourceType(), row.getSourceId(), row.getParentId(), label, sourceArchived,
                    "TASK", task.getId(), task.getCode(), task.getTitle(), task.getStatus(), task.getDueDate(), task.isArchived(),
                    !task.isArchived() && task.getStatus() != WorkStatus.COMPLETED, row.getCreatedAt());
        }
        return new FollowUpResponse(row.getId(), row.getSourceType(), row.getSourceId(), row.getParentId(), label, sourceArchived,
                "STEP", step.getId(), step.getCode(), step.getTitle(), step.getStatus(), step.getTargetDate(), step.isArchived(),
                !step.isArchived() && step.getStatus() != WorkStatus.COMPLETED, row.getCreatedAt());
    }
}
