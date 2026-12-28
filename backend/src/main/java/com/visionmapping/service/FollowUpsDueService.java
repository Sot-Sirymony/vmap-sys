package com.visionmapping.service;

import com.visionmapping.dto.request.SnoozeRequest;
import com.visionmapping.dto.response.FollowUpDueRow;
import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.FollowUpSnooze;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.FollowUpSnoozeRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import com.visionmapping.repository.PartnerRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.WaitingRequests;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V48 (FR-48-13): Follow-ups due, in one list. Rules only, no scoring (BRD 48 §7.6). Since V106 there is one row for
 * each request ({@link WaitingRequests}), plus partners Waiting with no open next action (V44) who have no request
 * of their own. A snoozed row leaves the list until its date. Snoozing changes no status. Everything is the
 * caller's own (rule 13).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class FollowUpsDueService {

    /** A snooze can be at most this far ahead. */
    static final int MAX_SNOOZE_DAYS = 365;
    static final String SNOOZE_DATE = "Choose a date after today, within a year.";

    private final EntityLookup lookup;
    private final ObstacleHelperRepository linkRepository;
    private final PartnerRepository partnerRepository;
    private final FollowUpSnoozeRepository snoozeRepository;
    private final WaitingRequests waitingRequests;
    private final Clock personClock;

    /** FR-48-13: everything due, the longest waiting first. */
    @Transactional(readOnly = true)
    public List<FollowUpDueRow> due() {
        Long userId = lookup.userId();
        LocalDate today = LocalDate.now(personClock);
        List<WaitingRequests.Request> requests = waitingRequests.all(userId).stream()
                .filter(WaitingRequests.Request::waiting).toList();
        List<FollowUpDueRow> rows = new ArrayList<>(requests.stream()
                .filter(request -> request.isDue(today)).map(FollowUpsDueService::row).toList());
        Set<Long> asked = requests.stream().map(WaitingRequests.Request::partner).filter(Objects::nonNull)
                .map(Partner::getId).collect(Collectors.toSet());
        Map<String, LocalDate> snoozed = snoozeRepository.findByUser_Id(userId).stream()
                .collect(Collectors.toMap(snooze -> key(snooze.getRecordType(), snooze.getRecordId()), FollowUpSnooze::getUntilDate));
        for (Partner partner : partnerRepository.findByUser_IdAndArchivedFalse(userId)) {
            if (partner.getStatus() == PartnerStatus.WAITING && !partner.hasOpenAction() && !asked.contains(partner.getId())
                    && awake(snoozed, SnoozeRecordType.PARTNER, partner.getId(), today)) {
                rows.add(new FollowUpDueRow(SnoozeRecordType.PARTNER, partner.getId(), partner.getName(), partner.getRole(),
                        partner.getLastContactOn(), partner.getId(), partner.getEmail(), null, null, null, null, null, null));
            }
        }
        rows.sort(Comparator.comparing(FollowUpDueRow::since, Comparator.nullsFirst(Comparator.naturalOrder()))
                .thenComparing(FollowUpDueRow::type).thenComparing(FollowUpDueRow::recordId));
        return rows;
    }

    /** V106 (FR-106-01): every request that waits for an answer, due or not. */
    @Transactional(readOnly = true)
    public List<FollowUpDueRow> waiting() {
        return waitingRequests.all(lookup.userId()).stream()
                .filter(WaitingRequests.Request::waiting)
                .map(FollowUpsDueService::row)
                .sorted(Comparator.comparing(FollowUpDueRow::dueOn, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(FollowUpDueRow::type).thenComparing(FollowUpDueRow::recordId))
                .toList();
    }

    private static FollowUpDueRow row(WaitingRequests.Request request) {
        CommunicationMessage message = request.message();
        Partner partner = request.partner();
        Helper helper = request.helper();
        Obstacle obstacle = request.obstacle();
        Long obstacleId = obstacle == null ? null : obstacle.getId();
        String obstacleTitle = obstacle == null ? null : obstacle.getTitle();
        Long partnerId = partner == null ? null : partner.getId();
        String email = partner == null ? null : partner.getEmail();
        Long helperId = helper == null ? null : helper.getId();
        String who = partner != null ? partner.getName() : helper != null ? helper.getName() : null;
        if (message != null) {
            return new FollowUpDueRow(SnoozeRecordType.MESSAGE, message.getId(), who, message.getSubject(), request.dueOn(),
                    partnerId, email, message.getId(), obstacleId, helperId, obstacleTitle, request.askedOn(), request.dueOn());
        }
        return new FollowUpDueRow(SnoozeRecordType.HELPER_LINK, request.link().getId(), who, obstacleTitle, request.askedOn(),
                partnerId, email, null, obstacleId, helperId, obstacleTitle, request.askedOn(), request.dueOn());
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
