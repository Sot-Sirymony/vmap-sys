package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReminderMessageKind;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.service.push.PushNotifier.Notice;
import com.visionmapping.service.reminder.ReminderClaims.Claim;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V87: turns a claimed reminder into what is sent and where; empty when there is nothing to say (BR-87-3). */
@Service
@RequiredArgsConstructor
class ReminderComposer {

    record Delivery(String address, ReminderMail mail) {
    }

    private final AppUserRepository users;
    private final MorningReminder morning;
    private final EveningReminder evening;
    private final ReturnReminder welcomeBack;
    private final ReminderTexts texts;
    private final ReminderLinkIssuer issuer;
    private final ReminderSite site;

    @Transactional
    public Optional<Delivery> compose(Claim claim) {
        AppUser user = users.findById(claim.userId()).orElse(null);
        if (user == null) {
            return Optional.empty();
        }
        Words words = texts.in(user.getLanguage());
        Optional<ReminderMessage> message = switch (claim.kind()) {
            case EVENING -> evening.compose(user, claim.day(), words);
            case RETURN -> Optional.of(welcomeBack.compose(user, claim.day(), words));
            case MORNING, TURNED_OFF, LESS, PAUSED -> morning.compose(user, claim.day(), words);
        };
        return message.map(found -> {
            String token = issuer.turnOffToken(user, kind(claim, user));
            return new Delivery(user.remindersGoTo(), ReminderMailLayout.render(
                    found.withOff(new Link(words.text("off.link"), site.action(token))), site.unsubscribe(token)));
        });
    }

    /** V118 (FR-118-27): what "Only this kind" means for this message. */
    private static ReminderMessageKind kind(Claim claim, AppUser user) {
        if (claim.kind() == ReminderKind.EVENING) {
            return ReminderMessageKind.EVENING;
        }
        return claim.kind() == ReminderKind.MORNING && MorningReminder.onlyReport(user, claim.day()) ? ReminderMessageKind.REPORT
                : ReminderMessageKind.MORNING;
    }

    /** FR-87-21: the same reminder as one line for a phone's lock screen. */
    @Transactional
    public Optional<Notice> note(Claim claim) {
        AppUser user = users.findById(claim.userId()).orElse(null);
        if (user == null) {
            return Optional.empty();
        }
        Words words = texts.in(user.getLanguage());
        Optional<ReminderNote> note = switch (claim.kind()) {
            case EVENING -> evening.note(user, claim.day(), words);
            case RETURN -> Optional.of(welcomeBack.note(user, claim.day(), words));
            case MORNING, TURNED_OFF, LESS, PAUSED -> morning.note(user, claim.day(), words);
        };
        return note.map(found -> found.notice(words, claim.kind() == ReminderKind.EVENING ? "evening" : "morning"));
    }
}
