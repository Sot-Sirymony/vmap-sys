package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.ContactChannel;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * V48 (FR-48-02): the whole conversation around one obstacle, helper, partner
 * or message, read in one request: the obstacles, their helpers with help
 * status, the partners, the messages, the contacts and the follow-up actions.
 * The status line (FR-48-03) is built from these by the app, with no AI.
 * Private journal fields (conflict reaction, criticism) are never included.
 */
public record StoryResponse(
        String kind,
        Long id,
        List<StoryObstacle> obstacles,
        List<StoryHelper> helpers,
        List<StoryPartner> partners,
        List<StoryMessage> messages,
        List<StoryContact> contacts,
        List<StoryAction> actions
) {

    public StoryResponse {
        obstacles = Copies.list(obstacles);
        helpers = Copies.list(helpers);
        partners = Copies.list(partners);
        messages = Copies.list(messages);
        contacts = Copies.list(contacts);
        actions = Copies.list(actions);
    }

    /** An obstacle; {@code closedOn} is the day it was Resolved or Accepted. */
    public record StoryObstacle(Long id, String title, ObstacleType obstacleType, ObstacleStatus status,
                                LocalDate closedOn, String rootCause) {
    }

    /** A helper on an obstacle (no obstacle when the helper is on none). The name is the partner's when linked. */
    public record StoryHelper(Long helperId, Long obstacleId, String name, HelperKind kind, HelpStatus helpStatus,
                              LocalDate askedOn, Long partnerId) {
    }

    public record StoryPartner(Long id, String code, String name, String email, PartnerStatus status, LocalDate lastContactOn) {
    }

    public record StoryMessage(Long id, String subject, CommunicationStatus status, Long partnerId, String partnerName,
                               Long obstacleId, Long helperId, LocalDate sentOn, LocalDate followUpDate, Long replyToMessageId,
                               Instant createdAt) {
    }

    public record StoryContact(Long id, Long partnerId, String partnerName, ContactChannel channel, LocalDate occurredOn,
                               String summary) {
    }

    /** V109: {@code obstacleId} says which obstacle an action on an obstacle, or on a helper of one, belongs to. */
    public record StoryAction(Long id, FollowUpSourceType sourceType, Long sourceId, String sourceLabel, String kind,
                              Long recordId, String title, WorkStatus status, LocalDate date, boolean open, Instant createdAt,
                              Long obstacleId) {
    }
}
