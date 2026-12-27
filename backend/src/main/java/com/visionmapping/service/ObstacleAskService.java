package com.visionmapping.service;

import com.visionmapping.dto.request.AskForHelpRequest;
import com.visionmapping.dto.request.MessageSentRequest;
import com.visionmapping.dto.response.AskForHelpResponse;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.mapper.VisionMappingMapper;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.HelperRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.ObstacleNextStep;
import java.time.Clock;
import java.time.LocalDate;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V80 (FR-80-05, FR-80-15 to FR-80-17, D-80-3): "Ask for help" from an obstacle, in one call. It finds or adds the
 * person (a person is entered once, D-80-2), puts them on the obstacle, saves the message linked to the obstacle and
 * the helper, and, when marked sent, moves the helper to Asked with a follow-up date through the V48 "I sent it"
 * rules. VMS sends nothing itself.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ObstacleAskService {

    static final String CLOSED = "This obstacle is closed. Reopen it to ask for help.";
    static final String WHO = "Choose who to ask, or type their name.";
    static final String NO_MESSAGE = "Write the message first.";
    static final String NOT_A_PERSON = "Only a person or an organization can be asked. Choose someone, or type a name.";

    private final EntityLookup lookup;
    private final VisionMappingMapper mapper;
    private final HelperService helperService;
    private final HelperRepository helperRepository;
    private final ObstacleService obstacleService;
    private final CommunicationMessageRepository messageRepository;
    private final MessageSendService messageSendService;
    private final Clock personClock;

    public AskForHelpResponse ask(Long obstacleId, AskForHelpRequest request) {
        Obstacle obstacle = lookup.obstacle(obstacleId);
        if (obstacle.getStatus() == ObstacleStatus.RESOLVED || obstacle.getStatus() == ObstacleStatus.ACCEPTED) {
            throw new BusinessRuleException(CLOSED);
        }
        if (request.messageBody() == null || request.messageBody().isBlank()) {
            throw new BusinessRuleException(NO_MESSAGE);
        }
        Helper helper = helperFor(obstacle, request);
        Partner partner = helperService.partnerToAsk(helper);
        if (partner == null) {
            throw new BusinessRuleException(NOT_A_PERSON);
        }
        boolean onObstacle = obstacle.getHelperLinks().stream().anyMatch(link -> link.getHelper().getId().equals(helper.getId()));
        if (!onObstacle) {
            obstacleService.addHelper(obstacle.getId(), new com.visionmapping.dto.request.ObstacleHelperLinkRequest(
                    helper.getId(), HelpStatus.TO_ASK, null));
        }
        String subject = request.subject() == null || request.subject().isBlank()
                ? cut("Help with: " + obstacle.getTitle(), 220) : request.subject().trim();
        CommunicationMessage message = messageRepository.save(CommunicationMessage.builder()
                .user(obstacle.getUser())
                .partner(partner)
                .relatedDream(obstacle.getRelatedDream())
                .relatedGoal(obstacle.getRelatedGoal())
                .relatedTask(obstacle.getRelatedTask())
                .relatedObstacle(obstacle)
                .relatedHelper(helper)
                .audience(partner.getName())
                .purpose(cut(obstacle.getTitle(), 500))
                .subject(subject)
                .messageBody(request.messageBody().trim())
                .status(CommunicationStatus.DRAFT)
                .build());
        CommunicationMessageResponse saved = mapper.toResponse(message);
        if (request.markSent()) {
            LocalDate followUp = request.followUpDate() == null
                    ? LocalDate.now(personClock).plusDays(ObstacleNextStep.FOLLOW_UP_DAYS) : request.followUpDate();
            saved = messageSendService.markSent(message.getId(), new MessageSentRequest(followUp)).message();
            // FR-80-18: a follow-up to someone already asked starts the wait again, so the row says Waiting.
            obstacle.getHelperLinks().stream()
                    .filter(link -> link.getHelper().getId().equals(helper.getId()) && link.getHelpStatus() == HelpStatus.ASKED)
                    .forEach(link -> link.setAskedOn(LocalDate.now(personClock)));
        }
        return new AskForHelpResponse(mapper.toResponse(obstacle), saved);
    }

    private Helper helperFor(Obstacle obstacle, AskForHelpRequest request) {
        if (request.helperId() != null) {
            Helper helper = lookup.ownedBy(helperRepository::findById, found -> found.getUser().getId(), "Helper", request.helperId());
            if (!helper.getKind().canBePartner()) {
                throw new BusinessRuleException(NOT_A_PERSON);
            }
            return helper;
        }
        if (request.personName() == null || request.personName().isBlank()) {
            throw new BusinessRuleException(WHO);
        }
        return helperService.helperForPerson(request.personName(), obstacle.getObstacleType());
    }

    private static String cut(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }
}
