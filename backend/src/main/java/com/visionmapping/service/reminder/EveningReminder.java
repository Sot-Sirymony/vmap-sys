package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.repository.DailyEntryRepository;
import com.visionmapping.repository.ReviewRepository;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V66 (GS-FR-34, GS-FR-13) and V87 (FR-87-08): the evening reflection, only
 * while the day has no answer. With the wisdom tools hidden it asks about the
 * day, only while the day is not closed.
 */
@Component
@RequiredArgsConstructor
class EveningReminder {

    private final DailyEntryRepository dailyEntries;
    private final ReviewRepository reviews;
    private final ReminderSite site;

    Optional<ReminderMessage> compose(AppUser user, LocalDate today, Words words) {
        boolean plain = user.isHideWisdom();
        if (plain ? closed(user.getId(), today) : answered(user.getId(), today)) {
            return Optional.empty();
        }
        Link main = plain ? new Link(words.text("open.close"), site.closeDay()) : new Link(words.text("open.log"), site.eveningLog());
        return Optional.of(new ReminderMessage(words.language(), words.text("subject.evening"),
                words.text("hello", "name", user.getFullName()), Line.of(words.text(plain ? "evening.plain" : "evening.verse")),
                List.of(), main, words.text("off.note"), null));
    }

    /** FR-87-21: the same question, on one line. */
    Optional<ReminderNote> note(AppUser user, LocalDate today, Words words) {
        return compose(user, today, words).map(message -> ReminderNote.of(message.subject(), message.main().url()));
    }

    private boolean answered(Long userId, LocalDate today) {
        return dailyEntries.findByUser_IdAndEntryDate(userId, today).map(entry -> entry.getApplied() != null).orElse(false);
    }

    private boolean closed(Long userId, LocalDate today) {
        return reviews.findFirstByUser_IdAndReviewTypeAndArchivedFalseAndReviewDateGreaterThanEqualAndReviewDateLessThanOrderByReviewDateDesc(
                userId, ReviewType.DAILY, today.atStartOfDay(), today.plusDays(1).atStartOfDay()).isPresent();
    }
}
