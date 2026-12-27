package com.visionmapping.service;

import com.visionmapping.dto.request.ContactLogRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.response.ContactLogResponse;
import com.visionmapping.entity.ContactLog;
import com.visionmapping.entity.ContactPoint;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.ContactLogRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.FollowUpRecorder;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V44 (FR-20 to FR-23) — the contact log: a call, message, meeting or email
 * with a partner, and the points agreed in it. Each ticked point becomes a task
 * linked back to it (a follow-up of type CONTACT_POINT). Logging a contact sets
 * the partner's last contact date and can move a To contact partner to
 * Contacted. Everything happens in one transaction (NFR-06).
 */
@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class ContactLogService {

    static final String CHOOSE_STEP = "Choose the step the tasks go on.";
    static final String ARCHIVED_PLACE = "That step is archived. Choose another.";
    static final String ARCHIVED_PARTNER = "Restore this partner first, then log a contact.";
    static final int DEFAULT_DUE_DAYS = 3;
    private static final int MAX_TITLE = 220;

    private final EntityLookup lookup;
    private final ContactLogRepository repository;
    private final TaskItemService taskItemService;
    private final FollowUpRecorder followUps;
    private final Clock personClock;

    public ContactLogResponse create(ContactLogRequest request) {
        Partner partner = lookup.partner(request.partnerId());
        if (partner.isArchived()) {
            throw new BusinessRuleException(ARCHIVED_PARTNER);
        }
        List<ContactLogRequest.Point> requested = request.points() == null ? List.of() : request.points();
        boolean anyTask = requested.stream().anyMatch(ContactLogRequest.Point::makeTask);
        VisionStep step = anyTask ? place(request.stepId(), partner) : null;
        ContactLog contact = ContactLog.builder()
                .user(lookup.currentUser())
                .partner(partner)
                .channel(request.channel())
                .occurredOn(request.occurredOn())
                .summary(blankToNull(request.summary()))
                .build();
        int position = 0;
        for (ContactLogRequest.Point point : requested) {
            contact.getPoints().add(ContactPoint.builder().contactLog(contact).position(position++).text(point.text().strip())
                    .dueDate(point.dueDate()).build());
        }
        ContactLog saved = repository.saveAndFlush(contact);
        String owner = request.owner() == null || request.owner().isBlank() ? lookup.currentUser().getFullName() : request.owner().strip();
        for (int index = 0; index < requested.size(); index++) {
            if (requested.get(index).makeTask()) {
                ContactPoint point = saved.getPoints().get(index);
                TaskItem task = makeTask(point, step, owner, partner, saved);
                point.setTask(task);
                followUps.record(FollowUpSourceType.CONTACT_POINT, point.getId(), saved.getId(), task, null, null);
            }
        }
        if (partner.getLastContactOn() == null || request.occurredOn().isAfter(partner.getLastContactOn())) {
            partner.setLastContactOn(request.occurredOn());
        }
        if (request.moveToContacted() && partner.getStatus() == PartnerStatus.TO_CONTACT) {
            partner.setStatus(PartnerStatus.CONTACTED);
        }
        log.info("Contact {} logged with partner {}: {} point(s)", saved.getId(), partner.getId(), saved.getPoints().size());
        return toResponse(saved);
    }

    /** FR-23: one partner's contacts, newest first. */
    @Transactional(readOnly = true)
    public List<ContactLogResponse> forPartner(Long partnerId) {
        Partner partner = lookup.partner(partnerId);
        return repository.findForPartner(lookup.userId(), partner.getId()).stream().map(ContactLogService::toResponse).toList();
    }

    /** Archives a contact (soft delete); its tasks stay, showing their source as archived. */
    public void archive(Long id) {
        repository.findByIdAndUser_Id(id, lookup.userId())
                .orElseThrow(() -> new ResourceNotFoundException("Contact " + id + " was not found."))
                .setArchived(true);
    }

    /** V109 (FR-109-16): brings an archived contact back, with its points and their tasks. */
    public void restore(Long id) {
        repository.findByIdAndUser_Id(id, lookup.userId())
                .orElseThrow(() -> new ResourceNotFoundException("Contact " + id + " was not found."))
                .setArchived(false);
    }

    /** Where the tasks go: the step chosen, else the partner's own step or its task's step. */
    private VisionStep place(@Nullable Long stepId, Partner partner) {
        VisionStep step = stepId != null ? lookup.step(stepId)
                : partner.getRelatedStep() != null ? partner.getRelatedStep()
                : partner.getRelatedTask() != null ? partner.getRelatedTask().getStep()
                : null;
        if (step == null) {
            throw new BusinessRuleException(CHOOSE_STEP);
        }
        if (step.isArchived()) {
            throw new BusinessRuleException(ARCHIVED_PLACE);
        }
        return step;
    }

    private TaskItem makeTask(ContactPoint point, VisionStep step, String owner, Partner partner, ContactLog contact) {
        String title = point.getText().length() > MAX_TITLE ? point.getText().substring(0, MAX_TITLE) : point.getText();
        LocalDate due = point.getDueDate() != null ? point.getDueDate() : LocalDate.now(personClock).plusDays(DEFAULT_DUE_DAYS);
        String description = "Agreed with " + partner.getName() + " on " + contact.getOccurredOn() + ".";
        Long taskId = taskItemService.createTask(new TaskItemRequest(step.getId(), title, description, owner, Priority.MEDIUM,
                null, null, due, WorkStatus.NOT_STARTED, BigDecimal.ZERO, null, null, null, null, null)).id();
        return lookup.task(taskId);
    }

    private static ContactLogResponse toResponse(ContactLog contact) {
        List<ContactLogResponse.Point> points = contact.getPoints().stream()
                .map(point -> {
                    TaskItem task = point.getTask();
                    return new ContactLogResponse.Point(point.getId(), point.getText(), point.getDueDate(),
                            task == null ? null : task.getId(), task == null ? null : task.getTitle(), task == null ? null : task.getStatus());
                })
                .toList();
        return new ContactLogResponse(contact.getId(), contact.getPartner().getId(), contact.getChannel(), contact.getOccurredOn(),
                contact.getSummary(), points, contact.getCreatedAt());
    }

    @Nullable
    private static String blankToNull(@Nullable String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
