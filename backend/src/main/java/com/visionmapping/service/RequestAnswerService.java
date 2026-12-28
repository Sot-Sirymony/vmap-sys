package com.visionmapping.service;

import com.visionmapping.dto.request.AnswerRequest;
import com.visionmapping.dto.response.AnswerResponse;
import com.visionmapping.dto.request.AnswerUndo;
import com.visionmapping.dto.response.MessageSentResponse.Change;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.RequestAnswer;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.FollowUpSnoozeRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.WaitingRequests;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V106 (FR-106-01 to FR-106-09): "They answered". One press writes the answer on the message, the person on the
 * obstacle and the partner together, or on none of them (NFR-106-01). Undo puts back only what still is as the
 * answer left it. An answer never closes an obstacle (BR-106-4). Everything is the caller's own (NFR-106-02).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class RequestAnswerService {

    static final String NOT_ASKED = "This message has not been sent yet, so there is no answer to write down.";
    static final String NEW_DATE = "Choose a date after today, within a year.";
    static final int MAX_DAYS_AHEAD = 365;
    private static final int MAX_NOTE = 500;

    /** FR-106-03: the stages a "yes" moves on to Agreed. */
    private static final Set<PartnerStatus> BEFORE_AGREED = Set.of(PartnerStatus.TO_CONTACT, PartnerStatus.CONTACTED,
            PartnerStatus.IN_TALKS, PartnerStatus.WAITING);

    private final EntityLookup lookup;
    private final WaitingRequests waitingRequests;
    private final FollowUpSnoozeRepository snoozeRepository;
    private final Clock personClock;

    /** An answer to a sent message. */
    public AnswerResponse answerMessage(Long messageId, AnswerRequest request) {
        CommunicationMessage message = lookup.communicationMessage(messageId);
        if (message.getStatus() == CommunicationStatus.DRAFT) {
            throw new BusinessRuleException(NOT_ASKED);
        }
        return apply(message, MessageSendService.helperLinkOf(message), request);
    }

    /** An answer from a person on an obstacle, with the latest message to them when there is one. */
    public AnswerResponse answerHelper(Long obstacleId, Long helperId, AnswerRequest request) {
        ObstacleHelper link = link(obstacleId, helperId);
        CommunicationMessage message = waitingRequests.on(link.getObstacle()).stream()
                .filter(found -> found.link() == link)
                .map(WaitingRequests.Request::message)
                .filter(java.util.Objects::nonNull)
                .findFirst().orElse(null);
        return apply(message, link, request);
    }

    private AnswerResponse apply(@Nullable CommunicationMessage message, @Nullable ObstacleHelper link, AnswerRequest request) {
        RequestAnswer answer = request.answer();
        LocalDate today = LocalDate.now(personClock);
        LocalDate newDate = request.followUpDate();
        if (answer == RequestAnswer.NOT_NOW
                && (newDate == null || !newDate.isAfter(today) || newDate.isAfter(today.plusDays(MAX_DAYS_AHEAD)))) {
            throw new BusinessRuleException(NEW_DATE);
        }
        Partner partner = message != null && message.getPartner() != null ? message.getPartner()
                : link == null ? null : link.getHelper().getPartner();
        AnswerUndo undo = new AnswerUndo(answer,
                message == null ? null : message.getId(),
                message == null ? null : message.getStatus(),
                message == null ? null : message.getResult(),
                message == null ? null : message.getFollowUpDate(),
                message != null && message.isNoFollowUp(),
                link == null ? null : link.getObstacle().getId(),
                link == null ? null : link.getHelper().getId(),
                link == null ? null : link.getHelpStatus(),
                link == null ? null : link.getAskedOn(),
                link == null ? null : link.getFollowUpDate(),
                link == null ? null : link.getNote(),
                partner == null ? null : partner.getId(),
                partner == null ? null : partner.getStatus());
        List<Change> changes = new ArrayList<>();
        String note = request.note() == null || request.note().isBlank() ? null : request.note().strip();

        if (message != null) {
            CommunicationStatus before = message.getStatus();
            if (note != null) {
                message.setResult(note);
            }
            switch (answer) {
                case WILL_HELP -> message.setStatus(CommunicationStatus.REPLIED);
                case CANNOT_HELP -> message.setStatus(CommunicationStatus.CLOSED);
                case NOT_NOW -> {
                    if (before != CommunicationStatus.FOLLOWED_UP) {
                        message.setStatus(CommunicationStatus.SENT);
                    }
                    message.setFollowUpDate(newDate);
                    message.setNoFollowUp(false);
                }
            }
            changes.add(new Change("MESSAGE", message.getId(), message.getSubject(), before.name(), message.getStatus().name()));
        }
        if (link != null) {
            HelpStatus before = link.getHelpStatus();
            HelpStatus after = switch (answer) {
                case WILL_HELP -> HelpStatus.HELPING;
                case NOT_NOW -> HelpStatus.ASKED;
                case CANNOT_HELP -> HelpStatus.CANNOT_HELP;
            };
            link.setHelpStatus(after);
            if (answer == RequestAnswer.NOT_NOW) {
                link.setFollowUpDate(newDate);
            }
            // Without a message, what they said is kept beside their name, unless a note is there already.
            if (message == null && note != null && link.getNote() == null) {
                link.setNote(note.length() > MAX_NOTE ? note.substring(0, MAX_NOTE) : note);
            }
            changes.add(new Change("HELPER", link.getHelper().getId(), displayName(link.getHelper()), before.name(), after.name()));
        }
        if (answer == RequestAnswer.WILL_HELP && partner != null && !partner.isArchived()
                && BEFORE_AGREED.contains(partner.getStatus())) {
            PartnerStatus before = partner.getStatus();
            partner.setStatus(PartnerStatus.AGREED);
            changes.add(new Change("PARTNER", partner.getId(), partner.getName(), before.name(), PartnerStatus.AGREED.name()));
        }
        if (answer == RequestAnswer.NOT_NOW) {
            // The date just chosen is the one that counts, so an earlier snooze is dropped.
            wake(SnoozeRecordType.MESSAGE, message == null ? null : message.getId());
            wake(SnoozeRecordType.HELPER_LINK, link == null ? null : link.getId());
        }
        return new AnswerResponse(changes, undo);
    }

    /** FR-106-06: Undo. Each record goes back only if it is still as the answer left it. */
    public void undo(AnswerUndo undo) {
        RequestAnswer answer = undo.answer();
        // NFR-106-02: whose records these are is checked first, even when nothing is left to put back.
        CommunicationMessage message = undo.messageId() == null ? null : lookup.communicationMessage(undo.messageId());
        ObstacleHelper link = undo.obstacleId() == null || undo.helperId() == null ? null : link(undo.obstacleId(), undo.helperId());
        Partner partner = undo.partnerId() == null ? null : lookup.partner(undo.partnerId());
        if (message != null && undo.messageStatus() != null) {
            boolean untouched = switch (answer) {
                case WILL_HELP -> message.getStatus() == CommunicationStatus.REPLIED;
                case CANNOT_HELP -> message.getStatus() == CommunicationStatus.CLOSED;
                case NOT_NOW -> message.getStatus() == CommunicationStatus.SENT || message.getStatus() == CommunicationStatus.FOLLOWED_UP;
            };
            if (untouched) {
                message.setStatus(undo.messageStatus());
                message.setResult(undo.result());
                message.setFollowUpDate(undo.followUpDate());
                message.setNoFollowUp(undo.noFollowUp());
            }
        }
        if (link != null && undo.helpStatus() != null) {
            HelpStatus expected = switch (answer) {
                case WILL_HELP -> HelpStatus.HELPING;
                case NOT_NOW -> HelpStatus.ASKED;
                case CANNOT_HELP -> HelpStatus.CANNOT_HELP;
            };
            if (link.getHelpStatus() == expected) {
                link.setHelpStatus(undo.helpStatus());
                // The day first asked, not the day of this Undo.
                link.setAskedOn(undo.askedOn());
                link.setFollowUpDate(undo.linkFollowUpDate());
                link.setNote(undo.linkNote());
            }
        }
        if (partner != null && undo.partnerStatus() != null && answer == RequestAnswer.WILL_HELP) {
            if (partner.getStatus() == PartnerStatus.AGREED) {
                partner.setStatus(undo.partnerStatus());
            }
        }
    }

    private ObstacleHelper link(Long obstacleId, Long helperId) {
        return lookup.obstacle(obstacleId).getHelperLinks().stream()
                .filter(link -> link.getHelper().getId().equals(helperId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Helper " + helperId + " is not on this obstacle."));
    }

    private void wake(SnoozeRecordType type, @Nullable Long recordId) {
        if (recordId != null) {
            snoozeRepository.findByUser_IdAndRecordTypeAndRecordId(lookup.userId(), type, recordId).ifPresent(snoozeRepository::delete);
        }
    }

    private static String displayName(Helper helper) {
        return helper.getPartner() == null ? helper.getName() : helper.getPartner().getName();
    }
}
