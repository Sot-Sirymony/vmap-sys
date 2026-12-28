package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.AnswerRequest;
import com.visionmapping.dto.response.AnswerResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.FollowUpSnooze;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.RequestAnswer;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.FollowUpSnoozeRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.WaitingRequests;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** V106: the rules of "They answered" and of which requests still wait, case by case (FR-106-02 to 11). */
class RequestAnswerRulesTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private final EntityLookup lookup = mock(EntityLookup.class);
    private final CommunicationMessageRepository messages = mock(CommunicationMessageRepository.class);
    private final ObstacleHelperRepository links = mock(ObstacleHelperRepository.class);
    private final FollowUpSnoozeRepository snoozes = mock(FollowUpSnoozeRepository.class);
    private final WaitingRequests waiting = new WaitingRequests(messages, links, snoozes);
    private final RequestAnswerService service = new RequestAnswerService(lookup, waiting, snoozes,
            Clock.fixed(Instant.parse("2026-03-10T08:00:00Z"), ZoneOffset.UTC));

    private final AppUser user = AppUser.builder().id(1L).build();
    private final Partner partner = Partner.builder().id(5L).name("Dara").status(PartnerStatus.CONTACTED).build();
    private final Helper helper = Helper.builder().id(7L).name("A course").build();
    private final Obstacle obstacle = Obstacle.builder().id(9L).user(user).status(ObstacleStatus.OPEN).build();
    private final ObstacleHelper link = ObstacleHelper.builder().id(11L).obstacle(obstacle).helper(helper)
            .helpStatus(HelpStatus.ASKED).askedOn(TODAY.minusDays(3)).build();

    private CommunicationMessage message(long id, CommunicationStatus status) {
        return CommunicationMessage.builder().id(id).user(user).partner(partner).status(status).subject("Help")
                .sentOn(TODAY.minusDays(3)).build();
    }

    private static AnswerRequest request(RequestAnswer answer, LocalDate date, String note) {
        return new AnswerRequest(answer, note, date);
    }

    @Test
    void notNowNeedsADateAfterTodayAndWithinAYear() {
        CommunicationMessage sent = message(1, CommunicationStatus.SENT);
        when(lookup.communicationMessage(1L)).thenReturn(sent);
        for (LocalDate date : new LocalDate[] {null, TODAY, TODAY.plusDays(366)}) {
            assertThatThrownBy(() -> service.answerMessage(1L, request(RequestAnswer.NOT_NOW, date, null)))
                    .isInstanceOf(BusinessRuleException.class);
        }
        service.answerMessage(1L, request(RequestAnswer.NOT_NOW, TODAY.plusDays(7), " "));
        assertThat(sent.getStatus()).isEqualTo(CommunicationStatus.SENT);
        assertThat(sent.getFollowUpDate()).isEqualTo(TODAY.plusDays(7));
        assertThat(sent.getResult()).isNull();
    }

    @Test
    void aFollowUpStaysAFollowUpAndUndoPutsTheDateBack() {
        CommunicationMessage followed = message(1, CommunicationStatus.FOLLOWED_UP);
        when(lookup.communicationMessage(1L)).thenReturn(followed);
        AnswerResponse answered = service.answerMessage(1L, request(RequestAnswer.NOT_NOW, TODAY.plusDays(7), "Busy"));
        assertThat(followed.getStatus()).isEqualTo(CommunicationStatus.FOLLOWED_UP);
        service.undo(answered.undo());
        assertThat(followed.getFollowUpDate()).isNull();
        assertThat(followed.getResult()).isNull();
    }

    @Test
    void undoLeavesWhatWasChangedAfterTheAnswer() {
        CommunicationMessage sent = message(1, CommunicationStatus.SENT);
        sent.setRelatedObstacle(obstacle);
        sent.setRelatedHelper(helper);
        helper.setPartner(partner);
        obstacle.setHelperLinks(new ArrayList<>(List.of(link)));
        when(lookup.communicationMessage(1L)).thenReturn(sent);
        when(lookup.obstacle(9L)).thenReturn(obstacle);
        when(lookup.partner(5L)).thenReturn(partner);
        for (RequestAnswer answer : RequestAnswer.values()) {
            sent.setStatus(CommunicationStatus.SENT);
            link.setHelpStatus(HelpStatus.ASKED);
            partner.setStatus(PartnerStatus.CONTACTED);
            AnswerResponse answered = service.answerMessage(1L, request(answer, TODAY.plusDays(2), null));
            sent.setStatus(CommunicationStatus.DRAFT);
            link.setHelpStatus(HelpStatus.DONE);
            partner.setStatus(PartnerStatus.DECLINED);
            service.undo(answered.undo());
            assertThat(sent.getStatus()).isEqualTo(CommunicationStatus.DRAFT);
            assertThat(link.getHelpStatus()).isEqualTo(HelpStatus.DONE);
            assertThat(partner.getStatus()).isEqualTo(PartnerStatus.DECLINED);
        }
    }

    @Test
    void aResourceWithoutAMessageKeepsTheNoteAndCanBeUndone() {
        obstacle.setHelperLinks(new ArrayList<>(List.of(link)));
        when(lookup.obstacle(9L)).thenReturn(obstacle);
        when(lookup.userId()).thenReturn(1L);
        FollowUpSnooze snooze = FollowUpSnooze.builder().recordType(SnoozeRecordType.HELPER_LINK).recordId(11L)
                .untilDate(TODAY.plusDays(1)).build();
        when(snoozes.findByUser_IdAndRecordTypeAndRecordId(1L, SnoozeRecordType.HELPER_LINK, 11L)).thenReturn(Optional.of(snooze));

        service.answerHelper(9L, 7L, request(RequestAnswer.NOT_NOW, TODAY.plusDays(5), "x".repeat(600)));
        assertThat(link.getNote()).hasSize(500);
        assertThat(link.getFollowUpDate()).isEqualTo(TODAY.plusDays(5));
        verify(snoozes).delete(snooze);

        AnswerResponse yes = service.answerHelper(9L, 7L, request(RequestAnswer.WILL_HELP, null, "Another note"));
        assertThat(yes.changes()).extracting(change -> change.name()).containsExactly("A course");
        assertThat(link.getNote()).hasSize(500);
        service.undo(yes.undo());
        assertThat(link.getHelpStatus()).isEqualTo(HelpStatus.ASKED);
        assertThatThrownBy(() -> service.answerHelper(9L, 99L, request(RequestAnswer.WILL_HELP, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void anArchivedPartnerIsNotMovedToAgreed() {
        partner.archive("group");
        when(lookup.communicationMessage(1L)).thenReturn(message(1, CommunicationStatus.SENT));
        service.answerMessage(1L, request(RequestAnswer.WILL_HELP, null, null));
        assertThat(partner.getStatus()).isEqualTo(PartnerStatus.CONTACTED);
    }

    @Test
    void theLatestSentMessageDecidesAndASnoozeMovesTheDate() {
        CommunicationMessage first = message(1, CommunicationStatus.SENT);
        first.setSentOn(TODAY.minusDays(20));
        CommunicationMessage second = message(2, CommunicationStatus.REPLIED);
        second.setReplyTo(first);
        CommunicationMessage draft = message(3, CommunicationStatus.DRAFT);
        CommunicationMessage quiet = message(4, CommunicationStatus.SENT);
        quiet.setNoFollowUp(true);
        CommunicationMessage unsent = message(5, CommunicationStatus.SENT);
        unsent.setSentOn(null);

        List<WaitingRequests.Request> found = WaitingRequests.group(List.of(first, second, draft, quiet, unsent), List.of());

        assertThat(found).hasSize(3);
        assertThat(found).filteredOn(r -> r.message() == second).singleElement().matches(r -> !r.waiting());
        assertThat(found).filteredOn(r -> r.message() == quiet).singleElement()
                .matches(r -> r.dueOn() == null && !r.isDue(TODAY));
        assertThat(found).filteredOn(r -> r.message() == unsent).singleElement()
                .matches(r -> r.askedOn() == null && r.dueOn() == null && r.obstacle() == null && r.helper() == null);

        when(messages.findByUser_Id(1L)).thenReturn(List.of(first, quiet));
        when(links.findActiveWithHelperByUserId(1L)).thenReturn(List.of());
        when(snoozes.findByUser_Id(any())).thenReturn(List.of(FollowUpSnooze.builder()
                .recordType(SnoozeRecordType.MESSAGE).recordId(1L).untilDate(TODAY.plusDays(4)).build()));
        assertThat(waiting.all(1L)).extracting(WaitingRequests.Request::dueOn).containsExactlyInAnyOrder(TODAY.plusDays(4), null);
    }

    @Test
    void anAskedPersonIsOneRequestWithOrWithoutAMessage() {
        helper.setPartner(partner);
        CommunicationMessage answered = message(1, CommunicationStatus.REPLIED);
        answered.setRelatedObstacle(obstacle);
        answered.setSentOn(TODAY.minusDays(10));
        // Asked again after that answer, without a new message.
        List<WaitingRequests.Request> again = WaitingRequests.group(List.of(answered), List.of(link));
        assertThat(again).singleElement().matches(r -> r.message() == null && r.waiting() && r.partner() == partner
                && r.obstacle() == obstacle && r.dueOn().equals(TODAY.plusDays(4)));

        link.setFollowUpDate(TODAY);
        link.setAskedOn(null);
        obstacle.setStatus(ObstacleStatus.RESOLVED);
        assertThat(WaitingRequests.group(List.of(), List.of(link))).singleElement()
                .matches(r -> !r.waiting() && r.dueOn().equals(TODAY) && r.askedOn() == null);

        // A message about an obstacle to a resource, and one to nobody in particular.
        helper.setPartner(null);
        CommunicationMessage toResource = message(2, CommunicationStatus.SENT);
        toResource.setPartner(null);
        toResource.setRelatedObstacle(obstacle);
        toResource.setRelatedHelper(helper);
        CommunicationMessage toNobody = message(3, CommunicationStatus.SENT);
        toNobody.setPartner(null);
        toNobody.setRelatedObstacle(obstacle);
        link.setHelpStatus(HelpStatus.CANNOT_HELP);
        assertThat(WaitingRequests.group(List.of(toResource, toNobody), List.of(link))).hasSize(2)
                .anyMatch(r -> r.message() == toResource && !r.waiting() && r.helper() == helper && r.partner() == null)
                .anyMatch(r -> r.message() == toNobody && r.waiting());
    }
}
