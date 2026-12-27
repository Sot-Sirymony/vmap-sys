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
import com.visionmapping.entity.Review;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.FollowUpEventType;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.FollowUpActionRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ReviewSpan;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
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
@lombok.extern.slf4j.Slf4j
public class FollowUpService {

    static final String NEEDS_OBSTACLE = "Say which obstacle this helper is on.";
    static final String CHECKLIST_SIZE = "A task with steps needs 2 to 10 steps.";
    static final String CHECKLIST_TASK = "Only a task can have a checklist of steps.";
    static final String FROM_CONTACT = "Make tasks from agreed points when you log the contact.";
    static final String NOT_AN_ANSWER = "Answer with Resolved, Not yet or Add next action.";

    private final EntityLookup lookup;
    private final FollowUpActionRepository repository;
    private final PlanActionService planActionService;
    private final HelperActionService helperActionService;
    private final ObstacleRepository obstacleRepository;
    private final HelperRepository helperRepository;
    private final PartnerRepository partnerRepository;
    private final CommunicationMessageRepository messageRepository;
    private final com.visionmapping.repository.ContactPointRepository contactPointRepository;
    private final com.visionmapping.repository.ReviewRepository reviewRepository;
    private final TaskChecklistService checklistService;
    private final com.visionmapping.service.support.FollowUpAudit audit;

    /** FU-FR-03: makes the task or step through the source's own service and returns the new follow-up. */
    public FollowUpResponse create(FollowUpRequest request) {
        List<String> checklist = request.checklist() == null ? List.of() : request.checklist();
        if (!checklist.isEmpty()) {
            if (request.kind() != HelperActionRequest.Kind.TASK) {
                throw new BusinessRuleException(CHECKLIST_TASK);
            }
            if (checklist.size() < 2 || checklist.size() > TaskChecklistService.MAX_ITEMS) {
                throw new BusinessRuleException(CHECKLIST_SIZE);
            }
        }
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
            case REVIEW -> planActionService.createForReview(request.sourceId(), plan, request.sourceText());
            case CONTACT_POINT -> throw new BusinessRuleException(FROM_CONTACT);
        }
        List<FollowUpResponse> actions = forSource(request.sourceType(), request.sourceId(), parentId);
        FollowUpResponse created = actions.get(0);
        // NFR-06: the checklist is made in the same transaction as the task.
        if (!checklist.isEmpty()) {
            checklistService.create(lookup.task(created.recordId()), checklist);
        }
        return created;
    }

    /** FU-FR-04: one source's follow-up actions, newest first. */
    @Transactional(readOnly = true)
    public List<FollowUpResponse> forSource(FollowUpSourceType type, Long sourceId, @Nullable Long parentId) {
        requireOwnSource(type, sourceId, parentId);
        return describe(repository.findForSource(lookup.userId(), type, sourceId, parentId));
    }

    /**
     * V44 (FR-30, NFR-07): records the answer to "Is it resolved?" for one of
     * the caller's follow-ups. The change itself (resolving, adding the next
     * action) goes through its own endpoint; this keeps the audit trail.
     */
    public void answer(Long followUpId, @Nullable FollowUpEventType answer) {
        // Ownership first, so another user's follow-up is "not found" whatever the body says.
        FollowUpAction action = repository.findById(followUpId)
                .filter(found -> found.getUser().getId().equals(lookup.userId()))
                .orElseThrow(() -> new com.visionmapping.exception.ResourceNotFoundException("Follow-up " + followUpId + " was not found."));
        if (answer == null || answer == FollowUpEventType.CREATED || answer == FollowUpEventType.UNDONE) {
            throw new BusinessRuleException(NOT_AN_ANSWER);
        }
        audit.record(action, answer);
    }

    /** V44 (FR-34): a coach's read-only view of a participant's follow-ups, newest first. What a review says stays private (V108). */
    @Transactional(readOnly = true)
    public List<FollowUpResponse> allFor(Long userId) {
        return describe(repository.findAllForUser(userId)).stream().map(FollowUpResponse::withoutSourceText).toList();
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
            case REVIEW -> lookup.review(sourceId);
            case OBSTACLE_HELPER -> {
                if (parentId == null) {
                    throw new BusinessRuleException(NEEDS_OBSTACLE);
                }
                lookup.obstacle(parentId);
            }
            case CONTACT_POINT -> {
                // The point's own log must be the caller's (parent id); the rows are user-scoped too.
                if (parentId == null) {
                    throw new BusinessRuleException(FROM_CONTACT);
                }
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
        Map<Long, com.visionmapping.entity.ContactPoint> points = byId(contactPointRepository.findAllById(ids(rows, FollowUpSourceType.CONTACT_POINT, false)),
                com.visionmapping.entity.ContactPoint::getId);
        Map<Long, Review> reviews = byId(reviewRepository.findAllById(ids(rows, FollowUpSourceType.REVIEW, false)), Review::getId);
        return rows.stream()
                .filter(row -> row.getTask() != null || row.getStep() != null)
                .sorted(Comparator.comparing(FollowUpAction::getCreatedAt).thenComparing(FollowUpAction::getId).reversed())
                .map(row -> toResponse(row, new Sources(obstacles, helpers, partners, messages, points, reviews)))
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

    /** The sources of a list of follow-ups, loaded once per type. */
    private record Sources(Map<Long, Obstacle> obstacles, Map<Long, Helper> helpers, Map<Long, Partner> partners,
            Map<Long, CommunicationMessage> messages, Map<Long, com.visionmapping.entity.ContactPoint> points, Map<Long, Review> reviews) {

        Sources {
            obstacles = com.visionmapping.util.Copies.map(obstacles);
            helpers = com.visionmapping.util.Copies.map(helpers);
            partners = com.visionmapping.util.Copies.map(partners);
            messages = com.visionmapping.util.Copies.map(messages);
            points = com.visionmapping.util.Copies.map(points);
            reviews = com.visionmapping.util.Copies.map(reviews);
        }
    }

    private static FollowUpResponse toResponse(FollowUpAction row, Sources sources) {
        Map<Long, Obstacle> obstacles = sources.obstacles();
        Map<Long, Helper> helpers = sources.helpers();
        Map<Long, Partner> partners = sources.partners();
        Map<Long, CommunicationMessage> messages = sources.messages();
        String label;
        boolean sourceArchived;
        Long partnerId = null;
        ReviewSpan span = null;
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
                partnerId = row.getSourceId();
            }
            case CONTACT_POINT -> {
                com.visionmapping.entity.ContactPoint point = sources.points().get(row.getSourceId());
                label = point == null ? "" : point.getText() + " · " + point.getContactLog().getPartner().getName();
                sourceArchived = point == null || point.getContactLog().isArchived();
                partnerId = point == null ? null : point.getContactLog().getPartner().getId();
            }
            case REVIEW -> {
                Review review = sources.reviews().get(row.getSourceId());
                span = review == null ? null : ReviewSpan.of(review);
                label = span == null ? "" : span.words();
                sourceArchived = review == null || review.isArchived();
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
        ReviewType reviewType = span == null ? null : span.type();
        LocalDate start = span == null ? null : span.start();
        LocalDate end = span == null ? null : span.end();
        if (task != null) {
            return new FollowUpResponse(row.getId(), row.getSourceType(), row.getSourceId(), row.getParentId(), label, sourceArchived,
                    "TASK", task.getId(), task.getCode(), task.getTitle(), task.getStatus(), task.getDueDate(), task.isArchived(),
                    !task.isArchived() && task.getStatus() != WorkStatus.COMPLETED, row.getCreatedAt(), partnerId,
                    row.getSourceText(), reviewType, start, end);
        }
        return new FollowUpResponse(row.getId(), row.getSourceType(), row.getSourceId(), row.getParentId(), label, sourceArchived,
                "STEP", step.getId(), step.getCode(), step.getTitle(), step.getStatus(), step.getTargetDate(), step.isArchived(),
                !step.isArchived() && step.getStatus() != WorkStatus.COMPLETED, row.getCreatedAt(), partnerId,
                row.getSourceText(), reviewType, start, end);
    }
}
