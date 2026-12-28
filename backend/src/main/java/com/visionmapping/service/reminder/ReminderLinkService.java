package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.ReminderLinkResponse;
import com.visionmapping.dto.response.ReminderLinkResponse.State;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ReminderLink;
import com.visionmapping.entity.enums.ReminderAction;
import com.visionmapping.entity.enums.ReminderChoice;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.ReminderLinkRepository;
import com.visionmapping.service.reminder.ReminderLinkActions.Target;
import com.visionmapping.service.support.RequestRateLimiter;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * V87 (FR-87-10, FR-87-12 to FR-87-15): the small page behind a reminder's
 * link. Reading never changes anything, because mail programs open links to
 * check them. An unknown link and a person who may not use it say the same.
 */
@Service
@RequiredArgsConstructor
public class ReminderLinkService {

    static final Duration UNDO_FOR = Duration.ofMinutes(10);

    private final ReminderLinkRepository links;
    private final ReminderLinkActions actions;
    private final RequestRateLimiter rateLimiter;
    private final ReminderSite site;
    private final Clock clock;

    public ReminderLinkResponse view(String token, String clientIp) {
        ReminderLink link = find(token, clientIp).orElse(null);
        return link == null ? unknown() : look(link).answer();
    }

    /** choice counts only for "Fewer or no reminders" (V118); a link from before V118 is pressed without one and turns off all. */
    public ReminderLinkResponse press(String token, ReminderChoice choice, String clientIp, boolean nextMonday) {
        ReminderLink link = find(token, clientIp).orElse(null);
        if (link == null) {
            return unknown();
        }
        Look look = look(link);
        if (look.answer().state() != State.READY) {
            return look.answer();
        }
        try {
            if (!actions.press(link.getId(), choice, nextMonday)) {
                return ReminderLinkResponse.of(State.USED, language(link));
            }
        } catch (BusinessRuleException refused) {
            return answer(link, look.target(), State.REFUSED, refused.getMessage(), false);
        }
        boolean past = link.getAction() == ReminderAction.MOVE && look.target() != null && look.target().stepDay() != null
                && ReminderLinkActions.movedTo(LocalDate.now(clock.withZone(ReminderLinkActions.zone(link.getUser()))), nextMonday)
                        .isAfter(look.target().stepDay());
        // Read again: the press noted what was chosen.
        return answer(links.findByHash(link.getTokenHash()).orElseThrow(), look.target(), State.DONE, null, past);
    }

    /** FR-87-13: for at most ten minutes after the press, and only while nothing newer would be lost. */
    public ReminderLinkResponse undo(String token, String clientIp) {
        ReminderLink link = find(token, clientIp).orElse(null);
        if (link == null || link.getUsedAt() == null) {
            return unknown();
        }
        Target target = link.getItemId() == null ? null : actions.target(link).orElse(null);
        try {
            boolean undone = link.getUsedAt().plus(UNDO_FOR).isAfter(Instant.now(clock)) && actions.undo(link.getId());
            return answer(link, target, undone ? State.UNDONE : State.TOO_LATE_TO_UNDO, null, false);
        } catch (BusinessRuleException refused) {
            return answer(link, target, State.REFUSED, refused.getMessage(), false);
        }
    }

    /** FR-87-10 and RFC 8058: the mail program's own unsubscribe button. Pressing it twice is fine. */
    public void unsubscribe(String token, String clientIp) {
        find(token, clientIp).filter(link -> link.getAction() == ReminderAction.TURN_OFF && look(link).answer().state() == State.READY)
                .ifPresent(link -> actions.press(link.getId(), ReminderChoice.ALL, false));
    }

    /** Where a person who opens the unsubscribe address in a browser goes: the page with the button. */
    public String page(String token) {
        return site.action(token);
    }

    private record Look(ReminderLinkResponse answer, @Nullable Target target) {
    }

    private Look look(ReminderLink link) {
        if (link.getUsedAt() != null) {
            return new Look(ReminderLinkResponse.of(State.USED, language(link)), null);
        }
        if (!link.getExpiresAt().isAfter(Instant.now(clock))) {
            return new Look(ReminderLinkResponse.of(State.EXPIRED, language(link)), null);
        }
        AppUser user = link.getUser();
        if (link.getAction() == ReminderAction.TURN_OFF) {
            return new Look(answer(link, null, ReminderSwitches.of(user).isOff() ? State.REMINDERS_OFF : State.READY, null, false), null);
        }
        if (!user.isRemindersEnabled()) {
            return new Look(ReminderLinkResponse.of(State.REMINDERS_OFF, language(link)), null);
        }
        Target target = actions.target(link).orElse(null);
        State state = State.READY;
        if (target == null) {
            state = State.ITEM_GONE;
        } else if (target.status() == WorkStatus.COMPLETED) {
            state = State.ITEM_DONE;
        } else if (!Objects.equals(target.day(), link.getItemDay())) {
            state = State.ITEM_MOVED;
        }
        return new Look(answer(link, target, state, null, false), target);
    }

    private ReminderLinkResponse answer(ReminderLink link, @Nullable Target target, State state, @Nullable String reason, boolean past) {
        return new ReminderLinkResponse(state, link.getAction().name(), target == null ? null : target.title(), reason,
                target == null ? null : target.openPath(), past, state == State.DONE, language(link),
                kindToOffer(link, state), link.getChoice() == null ? null : link.getChoice().name(),
                link.getChoice() == ReminderChoice.PAUSE ? link.getUser().getRemindersPausedUntil() : null);
    }

    /** V118: the kind this link can turn off, while that kind is on; after the press, the kind it turned off. */
    @Nullable
    private static String kindToOffer(ReminderLink link, State state) {
        if (link.getMessageKind() == null) {
            return null;
        }
        ReminderSwitches switches = ReminderSwitches.of(link.getUser());
        boolean on = !switches.equals(switches.without(link.getMessageKind()));
        return on || state != State.READY ? link.getMessageKind().name() : null;
    }

    private Optional<ReminderLink> find(String token, String clientIp) {
        String hash = ReminderLinkIssuer.hash(token);
        rateLimiter.check(RequestRateLimiter.Action.REMINDER_LINK, "ip:" + clientIp);
        rateLimiter.check(RequestRateLimiter.Action.REMINDER_LINK, "link:" + hash);
        return links.findByHash(hash).filter(link -> link.getUser().getStatus() == UserStatus.ACTIVE);
    }

    private static ReminderLinkResponse unknown() {
        return ReminderLinkResponse.of(State.UNKNOWN, ReminderTexts.ENGLISH);
    }

    private static String language(ReminderLink link) {
        return ReminderTexts.KHMER.equals(link.getUser().getLanguage()) ? ReminderTexts.KHMER : ReminderTexts.ENGLISH;
    }
}
