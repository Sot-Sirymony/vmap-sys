package com.visionmapping.service;

import com.visionmapping.dto.response.FollowUpResponse;
import com.visionmapping.dto.response.StoryResponse.StoryAction;
import com.visionmapping.dto.response.StoryResponse.StoryContact;
import com.visionmapping.dto.response.StoryResponse.StoryHelper;
import com.visionmapping.dto.response.StoryResponse.StoryMessage;
import com.visionmapping.dto.response.StoryResponse.StoryObstacle;
import com.visionmapping.dto.response.StoryResponse.StoryPartner;
import com.visionmapping.dto.response.StoryResponse;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.ContactLog;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.ContactLogRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V48 (FR-48-02, NFR-48-01): the story of one obstacle, helper, partner or
 * message, read in one request. Starting from the record, it takes one step
 * outwards: the obstacles involved, every helper on them, the partners those
 * helpers stand for, the messages about any of these, the partners' contacts
 * and every follow-up action of these sources. Everything is the caller's own
 * (rule 13); another user's record is "not found". Names are shown to the
 * user only and never sent to the AI (D-30-3).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class StoryService {

    /** NFR-48-01: the newest contacts shown. */
    static final int MAX_CONTACTS = 20;

    private final EntityLookup lookup;
    private final HelperService helperService;
    private final HelperRepository helperRepository;
    private final ObstacleHelperRepository linkRepository;
    private final CommunicationMessageRepository messageRepository;
    private final ContactLogRepository contactLogRepository;
    private final FollowUpService followUpService;
    private final Clock personClock;

    /** The story of one record; {@code kind} is obstacle, helper, partner or message. */
    public StoryResponse story(String kind, Long id) {
        Seeds seeds = new Seeds();
        String normalised = kind == null ? "" : kind.toLowerCase(Locale.ROOT);
        switch (normalised) {
            case "obstacle" -> seeds.addObstacle(lookup.obstacle(id));
            case "helper" -> {
                Helper helper = helperService.helper(id);
                seeds.addHelper(helper);
                linkRepository.findActiveByHelperId(helper.getId()).forEach(link -> seeds.addObstacle(link.getObstacle()));
            }
            case "partner" -> {
                Partner partner = lookup.partner(id);
                seeds.addPartner(partner);
                for (Helper helper : helperRepository.findByUser_IdAndPartner_Id(lookup.userId(), partner.getId())) {
                    seeds.addHelper(helper);
                    linkRepository.findActiveByHelperId(helper.getId()).forEach(link -> seeds.addObstacle(link.getObstacle()));
                }
            }
            case "message" -> {
                CommunicationMessage message = lookup.communicationMessage(id);
                seeds.messageIds.add(message.getId());
                if (message.getRelatedObstacle() != null) {
                    seeds.addObstacle(message.getRelatedObstacle());
                }
                if (message.getRelatedHelper() != null) {
                    seeds.addHelper(message.getRelatedHelper());
                }
                if (message.getPartner() != null) {
                    seeds.addPartner(message.getPartner());
                }
            }
            default -> throw new ResourceNotFoundException("Story kind " + kind + " was not found.");
        }
        return build(normalised, id, seeds);
    }

    private StoryResponse build(String kind, Long id, Seeds seeds) {
        // Every helper on the obstacles involved, and the partners they stand for.
        List<StoryHelper> helpers = new ArrayList<>();
        Set<Long> linkedHelperIds = new java.util.HashSet<>();
        for (Obstacle obstacle : seeds.obstacles.values()) {
            for (ObstacleHelper link : obstacle.getHelperLinks()) {
                Helper helper = link.getHelper();
                seeds.addHelper(helper);
                linkedHelperIds.add(helper.getId());
                helpers.add(helperRow(helper, obstacle.getId(), link));
            }
        }
        for (Helper helper : seeds.helpers.values()) {
            if (!linkedHelperIds.contains(helper.getId())) {
                helpers.add(helperRow(helper, null, null));
            }
            if (helper.getPartner() != null) {
                seeds.addPartner(helper.getPartner());
            }
        }

        // The messages about any of them, and the messages these follow up or are followed up by.
        List<CommunicationMessage> messages = messageRepository.findByUser_Id(lookup.userId()).stream()
                .filter(message -> !message.isArchived())
                .filter(message -> seeds.messageIds.contains(message.getId())
                        || (message.getRelatedObstacle() != null && seeds.obstacles.containsKey(message.getRelatedObstacle().getId()))
                        || (message.getRelatedHelper() != null && seeds.helpers.containsKey(message.getRelatedHelper().getId()))
                        || (message.getPartner() != null && seeds.partners.containsKey(message.getPartner().getId())))
                .sorted(Comparator.comparing(CommunicationMessage::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(CommunicationMessage::getId).reversed())
                .toList();
        Set<Long> messageIds = messages.stream().map(CommunicationMessage::getId).collect(Collectors.toSet());

        List<ContactLog> contacts = seeds.partners.values().stream()
                .flatMap(partner -> contactLogRepository.findForPartner(lookup.userId(), partner.getId()).stream())
                .sorted(Comparator.comparing(ContactLog::getOccurredOn).thenComparing(ContactLog::getId).reversed())
                .limit(MAX_CONTACTS)
                .toList();

        List<StoryAction> actions = followUpService.all().stream()
                .filter(action -> belongs(action, seeds, messageIds))
                .map(StoryService::actionRow)
                .toList();

        return new StoryResponse(kind, id,
                seeds.obstacles.values().stream().map(this::obstacleRow).toList(),
                helpers,
                seeds.partners.values().stream().map(StoryService::partnerRow).toList(),
                messages.stream().map(StoryService::messageRow).toList(),
                contacts.stream().map(StoryService::contactRow).toList(),
                actions);
    }

    private static boolean belongs(FollowUpResponse action, Seeds seeds, Set<Long> messageIds) {
        FollowUpSourceType type = action.sourceType();
        Long source = action.sourceId();
        return switch (type) {
            case OBSTACLE -> seeds.obstacles.containsKey(source);
            case OBSTACLE_HELPER -> seeds.obstacles.containsKey(action.parentId()) || seeds.helpers.containsKey(source);
            case PARTNER -> seeds.partners.containsKey(source);
            case MESSAGE -> messageIds.contains(source);
            case REVIEW -> false;
            case CONTACT_POINT -> action.partnerId() != null && seeds.partners.containsKey(action.partnerId());
        };
    }

    private StoryObstacle obstacleRow(Obstacle obstacle) {
        LocalDate closedOn = obstacle.getResolvedAt() == null ? null : LocalDate.ofInstant(obstacle.getResolvedAt(), personClock.getZone());
        return new StoryObstacle(obstacle.getId(), obstacle.getTitle(), obstacle.getObstacleType(),
                obstacle.getStatus(), closedOn, obstacle.getRootCause());
    }

    private static StoryHelper helperRow(Helper helper, @Nullable Long obstacleId, @Nullable ObstacleHelper link) {
        Partner partner = helper.getPartner();
        return new StoryHelper(helper.getId(), obstacleId, partner == null ? helper.getName() : partner.getName(), helper.getKind(),
                link == null ? null : link.getHelpStatus(), link == null ? null : link.getAskedOn(),
                partner == null ? null : partner.getId());
    }

    private static StoryPartner partnerRow(Partner partner) {
        return new StoryPartner(partner.getId(), partner.getCode(), partner.getName(), partner.getEmail(), partner.getStatus(),
                partner.getLastContactOn());
    }

    private static StoryMessage messageRow(CommunicationMessage message) {
        Partner partner = message.getPartner();
        return new StoryMessage(message.getId(), message.getSubject(), message.getStatus(),
                partner == null ? null : partner.getId(), partner == null ? null : partner.getName(),
                message.getRelatedObstacle() == null ? null : message.getRelatedObstacle().getId(),
                message.getRelatedHelper() == null ? null : message.getRelatedHelper().getId(),
                message.getSentOn(), message.getFollowUpDate(),
                message.getReplyTo() == null ? null : message.getReplyTo().getId(), message.getCreatedAt());
    }

    private static StoryContact contactRow(ContactLog contact) {
        return new StoryContact(contact.getId(), contact.getPartner().getId(), contact.getPartner().getName(), contact.getChannel(),
                contact.getOccurredOn(), contact.getSummary());
    }

    @Nullable
    private static Long obstacleOf(FollowUpResponse action) {
        return switch (action.sourceType()) {
            case OBSTACLE -> action.sourceId();
            case OBSTACLE_HELPER -> action.parentId();
            default -> null;
        };
    }

    private static StoryAction actionRow(FollowUpResponse action) {
        return new StoryAction(action.id(), action.sourceType(), action.sourceId(), action.sourceLabel(), action.kind(),
                action.recordId(), action.title(), action.status(), action.date(), action.open(), action.createdAt(), obstacleOf(action));
    }

    /** The records the story starts from, in the order they were found. */
    private static final class Seeds {
        private final Map<Long, Obstacle> obstacles = new LinkedHashMap<>();
        private final Map<Long, Helper> helpers = new LinkedHashMap<>();
        private final Map<Long, Partner> partners = new LinkedHashMap<>();
        private final Set<Long> messageIds = new java.util.HashSet<>();

        void addObstacle(Obstacle obstacle) {
            obstacles.putIfAbsent(obstacle.getId(), obstacle);
        }

        void addHelper(Helper helper) {
            helpers.putIfAbsent(helper.getId(), helper);
        }

        void addPartner(Partner partner) {
            partners.putIfAbsent(partner.getId(), partner);
        }
    }
}
