package com.visionmapping.service.support;

import com.visionmapping.entity.CommunicationMessage;
import com.visionmapping.entity.FollowUpSnooze;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.repository.CommunicationMessageRepository;
import com.visionmapping.repository.FollowUpSnoozeRepository;
import com.visionmapping.repository.ObstacleHelperRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V106 (FR-106-10, FR-106-11): the one place that says which requests for help wait for an answer, and until when.
 *
 * <p>A request is all messages to one person about one obstacle; without an obstacle it is a message with its
 * follow-ups. A person marked Asked on an obstacle without any message is a request too. The latest sent message
 * decides: Sent or Followed Up waits, Replied or Closed does not. Its date is its follow-up date, else 7 days after
 * it was sent; a snooze of the request moves it later.
 */
@Component
@RequiredArgsConstructor
public class WaitingRequests {

    /** D-106-4: a follow-up is due this many days after asking, when nothing else is chosen. */
    public static final int FOLLOW_UP_DAYS = 7;

    private static final java.util.Set<ObstacleStatus> OPEN = java.util.Set.of(ObstacleStatus.OPEN, ObstacleStatus.IN_PROGRESS);

    private final CommunicationMessageRepository messageRepository;
    private final ObstacleHelperRepository linkRepository;
    private final FollowUpSnoozeRepository snoozeRepository;

    /**
     * One request. {@code message} is the latest sent one, {@code link} the person's place on the obstacle;
     * at least one of the two is there. {@code waiting} false means it was answered. {@code dueOn} is null when
     * no follow-up was wanted.
     */
    public record Request(@Nullable CommunicationMessage message, @Nullable ObstacleHelper link, boolean waiting,
                          @Nullable LocalDate askedOn, @Nullable LocalDate dueOn) {

        public boolean isDue(LocalDate today) {
            return waiting && dueOn != null && !dueOn.isAfter(today);
        }

        @Nullable
        public Obstacle obstacle() {
            return message != null && message.getRelatedObstacle() != null ? message.getRelatedObstacle()
                    : link != null ? link.getObstacle() : null;
        }

        @Nullable
        public Helper helper() {
            return link != null ? link.getHelper() : message == null ? null : message.getRelatedHelper();
        }

        @Nullable
        public Partner partner() {
            if (message != null && message.getPartner() != null) {
                return message.getPartner();
            }
            Helper helper = helper();
            return helper == null ? null : helper.getPartner();
        }
    }

    /** Every request of one user, waiting or answered. */
    public List<Request> all(Long userId) {
        return snoozed(userId, group(messageRepository.findByUser_Id(userId), linkRepository.findActiveWithHelperByUserId(userId)));
    }

    /** The requests on one obstacle. */
    public List<Request> on(Obstacle obstacle) {
        List<CommunicationMessage> messages = messageRepository.findByRelatedObstacle_IdAndArchivedFalse(obstacle.getId());
        return snoozed(obstacle.getUser().getId(), group(messages, obstacle.getHelperLinks()));
    }

    private List<Request> snoozed(Long userId, List<Request> requests) {
        Map<String, LocalDate> until = snoozeRepository.findByUser_Id(userId).stream()
                .collect(Collectors.toMap(s -> s.getRecordType() + ":" + s.getRecordId(), FollowUpSnooze::getUntilDate));
        if (until.isEmpty()) {
            return requests;
        }
        return requests.stream().map(request -> {
            LocalDate due = request.dueOn();
            if (due == null) {
                return request;
            }
            if (request.message() != null) {
                due = later(due, until.get(SnoozeRecordType.MESSAGE + ":" + request.message().getId()));
            }
            if (request.link() != null) {
                due = later(due, until.get(SnoozeRecordType.HELPER_LINK + ":" + request.link().getId()));
            }
            return new Request(request.message(), request.link(), request.waiting(), request.askedOn(), due);
        }).toList();
    }

    private static LocalDate later(LocalDate date, @Nullable LocalDate other) {
        return other != null && other.isAfter(date) ? other : date;
    }

    /** The rule itself, on messages and helper links already loaded. */
    public static List<Request> group(Collection<CommunicationMessage> messages, Collection<ObstacleHelper> links) {
        Map<String, CommunicationMessage> latest = new LinkedHashMap<>();
        Comparator<CommunicationMessage> order = Comparator
                .comparing(WaitingRequests::sentDay, Comparator.nullsFirst(Comparator.naturalOrder()))
                .thenComparing(CommunicationMessage::getId, Comparator.nullsLast(Comparator.naturalOrder()));
        for (CommunicationMessage message : messages) {
            if (!message.isArchived() && message.getStatus() != CommunicationStatus.DRAFT) {
                latest.merge(key(message), message, (a, b) -> order.compare(a, b) >= 0 ? a : b);
            }
        }
        Map<String, ObstacleHelper> linkByKey = new HashMap<>();
        for (ObstacleHelper link : links) {
            if (!link.getHelper().isArchived() && !link.getObstacle().isArchived()) {
                linkByKey.putIfAbsent(key(link), link);
            }
        }
        List<Request> requests = new ArrayList<>();
        latest.forEach((key, message) -> requests.add(of(message, linkByKey.remove(key))));
        for (ObstacleHelper link : links) {
            if (linkByKey.get(key(link)) == link && link.getHelpStatus() == HelpStatus.ASKED) {
                requests.add(of(link));
            }
        }
        return requests;
    }

    private static Request of(CommunicationMessage message, @Nullable ObstacleHelper link) {
        LocalDate sent = sentDay(message);
        // Asked again, without a new message, after the last one was answered.
        if (link != null && link.getHelpStatus() == HelpStatus.ASKED && !awaitsReply(message)
                && link.getAskedOn() != null && sent != null && link.getAskedOn().isAfter(sent)) {
            return of(link);
        }
        boolean waiting = awaitsReply(message)
                && (link == null || link.getHelpStatus() != HelpStatus.DONE && link.getHelpStatus() != HelpStatus.CANNOT_HELP);
        LocalDate asked = link != null && link.getAskedOn() != null ? link.getAskedOn() : sent;
        LocalDate due = message.isNoFollowUp() ? null
                : message.getFollowUpDate() != null ? message.getFollowUpDate()
                : sent == null ? null : sent.plusDays(FOLLOW_UP_DAYS);
        return new Request(message, link, waiting, asked, due);
    }

    /** A person asked on an obstacle, without a message. */
    private static Request of(ObstacleHelper link) {
        LocalDate asked = link.getAskedOn();
        LocalDate due = link.getFollowUpDate() != null ? link.getFollowUpDate()
                : asked == null ? null : asked.plusDays(FOLLOW_UP_DAYS);
        return new Request(null, link, OPEN.contains(link.getObstacle().getStatus()), asked, due);
    }

    private static boolean awaitsReply(CommunicationMessage message) {
        return message.getStatus() == CommunicationStatus.SENT || message.getStatus() == CommunicationStatus.FOLLOWED_UP;
    }

    @Nullable
    private static LocalDate sentDay(CommunicationMessage message) {
        if (message.getSentOn() != null) {
            return message.getSentOn();
        }
        return message.getCreatedAt() == null ? null : LocalDate.ofInstant(message.getCreatedAt(), ZoneId.systemDefault());
    }

    private static String key(CommunicationMessage message) {
        Obstacle obstacle = message.getRelatedObstacle();
        if (obstacle == null) {
            CommunicationMessage first = message;
            while (first.getReplyTo() != null && first.getReplyTo().getRelatedObstacle() == null) {
                first = first.getReplyTo();
            }
            return "t" + first.getId();
        }
        Helper helper = message.getRelatedHelper();
        Partner partner = message.getPartner() != null ? message.getPartner() : helper == null ? null : helper.getPartner();
        return "o" + obstacle.getId() + (partner != null ? ":p" + partner.getId()
                : helper != null ? ":h" + helper.getId() : ":m" + message.getId());
    }

    private static String key(ObstacleHelper link) {
        Partner partner = link.getHelper().getPartner();
        return "o" + link.getObstacle().getId() + (partner != null ? ":p" + partner.getId() : ":h" + link.getHelper().getId());
    }
}
