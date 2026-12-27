package com.visionmapping.service;

import com.visionmapping.dto.request.FollowUpDraftRequest;
import com.visionmapping.dto.request.MessageSentRequest;
import com.visionmapping.dto.request.SentUndoRequest;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.MessageSentResponse.Change;
import com.visionmapping.dto.response.MessageSentResponse.Undo;
import com.visionmapping.dto.response.MessageSentResponse;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.FollowUpSnoozeRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V48: sending a message from the user's own email app, and following it up.
 *
 * <ul>
 *   <li>FR-48-12, "I sent it": a Draft becomes Sent with a follow-up date (7 days from today unless
 *       given, as Get help step 4); the helper it asks on its obstacle goes from To ask to Asked; a
 *       To contact partner becomes Contacted, the same moves V38.12 makes. Each change is returned so
 *       the app can name it (FR-48-14), with what Undo needs.</li>
 *   <li>Undo puts back only what still is as "I sent it" left it, so a later change by hand stays.</li>
 *   <li>FR-48-13, Write follow-up: a new Draft to the same partner, about the same obstacle and helper,
 *       linked to the first message.</li>
 * </ul>
 *
 * No business rule or status meaning changes (BR-48-02). VMS sends nothing (NFR-48-03).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class MessageSendService {

    static final String ONLY_DRAFTS = "Only a draft can be marked sent.";
    static final String NOT_SENT = "This message is no longer marked sent, so there is nothing to undo.";
    static final String FOLLOW_UP_IN_PAST = "Choose a follow-up date from today on.";
    /** V106 (D-106-4): the default follow-up, the same on every page. */
    static final int FOLLOW_UP_DAYS = com.visionmapping.service.support.WaitingRequests.FOLLOW_UP_DAYS;

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final CommunicationMessageRepository messageRepository;
    private final Clock personClock;
    private final FollowUpSnoozeRepository snoozeRepository;

    /** FR-48-12: marks a Draft as Sent and moves its helper and partner on. */
    public MessageSentResponse markSent(Long messageId, @Nullable MessageSentRequest request) {
        CommunicationMessage message = lookup.communicationMessage(messageId);
        if (message.getStatus() != CommunicationStatus.DRAFT) {
            throw new BusinessRuleException(ONLY_DRAFTS);
        }
        LocalDate today = LocalDate.now(personClock);
        boolean noFollowUp = request != null && Boolean.TRUE.equals(request.noFollowUp());
        LocalDate chosen = request == null ? null : request.followUpDate();
        LocalDate followUp = noFollowUp ? null : chosen == null ? today.plusDays(FOLLOW_UP_DAYS) : chosen;
        if (followUp != null && followUp.isBefore(today)) {
            throw new BusinessRuleException(FOLLOW_UP_IN_PAST);
        }
        List<Change> changes = new ArrayList<>();
        LocalDate previousFollowUp = message.getFollowUpDate();
        message.setStatus(CommunicationStatus.SENT);
        message.setSentOn(today);
        message.setFollowUpDate(followUp);
        message.setNoFollowUp(noFollowUp);
        changes.add(new Change("MESSAGE", message.getId(), message.getSubject(), CommunicationStatus.DRAFT.name(),
                CommunicationStatus.SENT.name()));

        ObstacleHelper link = helperLinkOf(message);
        HelpStatus previousHelp = null;
        if (link != null && (link.getHelpStatus() == HelpStatus.TO_ASK || link.getHelpStatus() == HelpStatus.CANNOT_HELP)) {
            previousHelp = link.getHelpStatus();
            link.setHelpStatus(HelpStatus.ASKED);
            link.setAskedOn(today);
            changes.add(new Change("HELPER", link.getHelper().getId(), displayName(link.getHelper()), previousHelp.name(),
                    HelpStatus.ASKED.name()));
        }

        if (link != null && link.getId() != null) {
            // V106: a new message restarts the wait, so an older snooze of this request no longer counts.
            snoozeRepository.findByUser_IdAndRecordTypeAndRecordId(lookup.userId(), SnoozeRecordType.HELPER_LINK, link.getId())
                    .ifPresent(snoozeRepository::delete);
        }

        Partner partner = message.getPartner();
        PartnerStatus previousPartner = null;
        if (partner != null && !partner.isArchived() && partner.getStatus() == PartnerStatus.TO_CONTACT) {
            previousPartner = partner.getStatus();
            partner.setStatus(PartnerStatus.CONTACTED);
            changes.add(new Change("PARTNER", partner.getId(), partner.getName(), previousPartner.name(),
                    PartnerStatus.CONTACTED.name()));
        }

        Undo undo = new Undo(previousFollowUp,
                previousHelp == null ? null : link.getObstacle().getId(),
                previousHelp == null ? null : link.getHelper().getId(), previousHelp,
                previousPartner == null ? null : partner.getId(), previousPartner);
        return new MessageSentResponse(mapper.toResponse(message), changes, undo);
    }

    /** FR-48-12: Undo, within the app's 8 seconds. Each record goes back only if it is still as "I sent it" left it. */
    public CommunicationMessageResponse undoSent(Long messageId, @Nullable SentUndoRequest undo) {
        CommunicationMessage message = lookup.communicationMessage(messageId);
        if (message.getStatus() != CommunicationStatus.SENT) {
            throw new BusinessRuleException(NOT_SENT);
        }
        message.setStatus(CommunicationStatus.DRAFT);
        message.setSentOn(null);
        message.setFollowUpDate(undo == null ? null : undo.followUpDate());
        if (undo != null && undo.helpStatus() != null && undo.obstacleId() != null && undo.helperId() != null) {
            Obstacle obstacle = lookup.obstacle(undo.obstacleId());
            obstacle.getHelperLinks().stream()
                    .filter(link -> link.getHelper().getId().equals(undo.helperId()) && link.getHelpStatus() == HelpStatus.ASKED)
                    .findFirst()
                    .ifPresent(link -> link.setHelpStatus(undo.helpStatus()));
        }
        if (undo != null && undo.partnerStatus() != null && undo.partnerId() != null) {
            Partner partner = lookup.partner(undo.partnerId());
            if (partner.getStatus() == PartnerStatus.CONTACTED) {
                partner.setStatus(undo.partnerStatus());
            }
        }
        return mapper.toResponse(message);
    }

    /** FR-48-13 (AC-48-07): a new Draft following up a message, linked to it. */
    public CommunicationMessageResponse followUpDraft(Long messageId, @Nullable FollowUpDraftRequest request) {
        CommunicationMessage first = lookup.communicationMessage(messageId);
        String subject = request == null || request.subject() == null || request.subject().isBlank()
                ? "Following up on " + Objects.requireNonNullElse(first.getSubject(), "my message")
                : request.subject().trim();
        CommunicationMessage draft = CommunicationMessage.builder()
                .user(first.getUser())
                .partner(first.getPartner())
                .relatedDream(first.getRelatedDream())
                .relatedGoal(first.getRelatedGoal())
                .relatedTask(first.getRelatedTask())
                .relatedObstacle(first.getRelatedObstacle())
                .relatedHelper(first.getRelatedHelper())
                .audience(first.getAudience())
                .purpose(first.getPurpose())
                .request(first.getRequest())
                .subject(subject.length() > 220 ? subject.substring(0, 220) : subject)
                .messageBody(request == null ? null : request.messageBody())
                .status(CommunicationStatus.DRAFT)
                .replyTo(first)
                .build();
        return mapper.toResponse(messageRepository.save(draft));
    }

    /** The helper link this message asks for help on: its own helper on its obstacle, else the partner's helper there. */
    @Nullable
    static ObstacleHelper helperLinkOf(CommunicationMessage message) {
        Obstacle obstacle = message.getRelatedObstacle();
        if (obstacle == null) {
            return null;
        }
        Helper helper = message.getRelatedHelper();
        Partner partner = message.getPartner();
        return obstacle.getHelperLinks().stream()
                .filter(link -> helper != null ? link.getHelper().getId().equals(helper.getId())
                        : partner != null && link.getHelper().getPartner() != null
                                && link.getHelper().getPartner().getId().equals(partner.getId()))
                .findFirst()
                .orElse(null);
    }

    private static String displayName(Helper helper) {
        return helper.getPartner() == null ? helper.getName() : helper.getPartner().getName();
    }
}
