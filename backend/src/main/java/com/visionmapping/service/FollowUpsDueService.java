package com.visionmapping.service;

import com.visionmapping.dto.request.SnoozeRequest;
import com.visionmapping.dto.response.FollowUpDueRow;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.FollowUpSnooze;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.FollowUpSnoozeRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V48 (FR-48-13): Follow-ups due, in one list. Rules only, no scoring
 * (BRD 48 §7.6):
 *
 * <ul>
 *   <li>messages Sent or Followed Up whose follow-up date is today or past;</li>
 *   <li>helpers Asked on an open obstacle for 7 or more days (Q-48-3);</li>
 *   <li>partners Waiting with no open next action (V44).</li>
 * </ul>
 *
 * A snoozed row leaves the list until its date. Snoozing changes no status.
 * Everything is the caller's own (rule 13).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class FollowUpsDueService {

    /** Q-48-3: an Asked helper shows after this many days. */
    static final int ASKED_DAYS = 7;
    /** A snooze can be at most this far ahead. */
    static final int MAX_SNOOZE_DAYS = 365;
    static final String SNOOZE_DATE = "Choose a date after today, within a year.";

    private static final Set<CommunicationStatus> AWAITING_REPLY = Set.of(CommunicationStatus.SENT, CommunicationStatus.FOLLOWED_UP);
    private static final Set<ObstacleStatus> OPEN = Set.of(ObstacleStatus.OPEN, ObstacleStatus.IN_PROGRESS);

    private final EntityLookup lookup;
    private final CommunicationMessageRepository messageRepository;
    private final ObstacleHelperRepository linkRepository;
    private final PartnerRepository partnerRepository;
    private final FollowUpSnoozeRepository snoozeRepository;
    private final Clock personClock;

    /** FR-48-13: everything due, the longest waiting first. */
    @Transactional(readOnly = true)
    public List<FollowUpDueRow> due() {
        Long userId = lookup.userId();
        LocalDate today = LocalDate.now(personClock);
        Map<String, LocalDate> snoozed = snoozeRepository.findByUser_Id(userId).stream()
                .collect(Collectors.toMap(snooze -> key(snooze.getRecordType(), snooze.getRecordId()), FollowUpSnooze::getUntilDate));
        List<FollowUpDueRow> rows = new ArrayList<>();
        for (CommunicationMessage message : messageRepository.findByUser_Id(userId)) {
            if (!message.isArchived() && AWAITING_REPLY.contains(message.getStatus()) && message.getFollowUpDate() != null
                    && !message.getFollowUpDate().isAfter(today) && awake(snoozed, SnoozeRecordType.MESSAGE, message.getId(), today)) {
                Partner partner = message.getPartner();
                rows.add(new FollowUpDueRow(SnoozeRecordType.MESSAGE, message.getId(),
                        partner == null ? null : partner.getName(), message.getSubject(), message.getFollowUpDate(),
                        partner == null ? null : partner.getId(), partner == null ? null : partner.getEmail(), message.getId(),
                        message.getRelatedObstacle() == null ? null : message.getRelatedObstacle().getId(),
                        message.getRelatedHelper() == null ? null : message.getRelatedHelper().getId()));
            }
        }
        LocalDate askedBy = today.minusDays(ASKED_DAYS);
        for (ObstacleHelper link : linkRepository.findActiveWithHelperByUserId(userId)) {
            if (link.getHelpStatus() == HelpStatus.ASKED && link.getAskedOn() != null && !link.getAskedOn().isAfter(askedBy)
                    && OPEN.contains(link.getObstacle().getStatus()) && awake(snoozed, SnoozeRecordType.HELPER_LINK, link.getId(), today)) {
                Partner partner = link.getHelper().getPartner();
                rows.add(new FollowUpDueRow(SnoozeRecordType.HELPER_LINK, link.getId(),
                        partner == null ? link.getHelper().getName() : partner.getName(), link.getObstacle().getTitle(),
                        link.getAskedOn(), partner == null ? null : partner.getId(), partner == null ? null : partner.getEmail(),
                        null, link.getObstacle().getId(), link.getHelper().getId()));
            }
        }
        for (Partner partner : partnerRepository.findByUser_IdAndArchivedFalse(userId)) {
            if (partner.getStatus() == PartnerStatus.WAITING && !partner.hasOpenAction()
                    && awake(snoozed, SnoozeRecordType.PARTNER, partner.getId(), today)) {
                rows.add(new FollowUpDueRow(SnoozeRecordType.PARTNER, partner.getId(), partner.getName(), partner.getRole(),
                        partner.getLastContactOn(), partner.getId(), partner.getEmail(), null, null, null));
            }
        }
        rows.sort(Comparator.comparing(FollowUpDueRow::since, Comparator.nullsFirst(Comparator.naturalOrder()))
                .thenComparing(FollowUpDueRow::type).thenComparing(FollowUpDueRow::recordId));
        return rows;
    }

    /** FR-48-13: puts one of the caller's rows off until a later date (one snooze per record, the latest wins). */
    public void snooze(SnoozeRequest request) {
        LocalDate today = LocalDate.now(personClock);
        if (!request.until().isAfter(today) || request.until().isAfter(today.plusDays(MAX_SNOOZE_DAYS))) {
            throw new BusinessRuleException(SNOOZE_DATE);
        }
        requireOwn(request.type(), request.recordId());
        Long userId = lookup.userId();
        FollowUpSnooze snooze = snoozeRepository.findByUser_IdAndRecordTypeAndRecordId(userId, request.type(), request.recordId())
                .orElseGet(() -> FollowUpSnooze.builder().user(lookup.currentUser()).recordType(request.type())
                        .recordId(request.recordId()).build());
        snooze.setUntilDate(request.until());
        snoozeRepository.save(snooze);
    }

    /** Undo of a snooze: the row is due again at once. */
    public void wake(SnoozeRecordType type, Long recordId) {
        requireOwn(type, recordId);
        snoozeRepository.findByUser_IdAndRecordTypeAndRecordId(lookup.userId(), type, recordId).ifPresent(snoozeRepository::delete);
    }

    private void requireOwn(SnoozeRecordType type, Long recordId) {
        switch (type) {
            case MESSAGE -> lookup.communicationMessage(recordId);
            case PARTNER -> lookup.partner(recordId);
            case HELPER_LINK -> linkRepository.findById(recordId)
                    .filter(link -> link.getObstacle().getUser().getId().equals(lookup.userId()))
                    .orElseThrow(() -> new ResourceNotFoundException("Helper link " + recordId + " was not found."));
        }
    }

    private static boolean awake(Map<String, LocalDate> snoozed, SnoozeRecordType type, Long id, LocalDate today) {
        LocalDate until = snoozed.get(key(type, id));
        return until == null || !until.isAfter(today);
    }

    private static String key(SnoozeRecordType type, Long id) {
        return type.name() + ":" + id;
    }
}
