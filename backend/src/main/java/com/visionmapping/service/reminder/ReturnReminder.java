package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.GrowthResponses.StepRef;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderMessage.Section;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

/**
 * V87 (FR-87-26, FR-87-27): the message on days 3, 7 and 14 of a quiet spell.
 * No counts of late work and no blame: one small next step and one button.
 */
@Component
@RequiredArgsConstructor
class ReturnReminder {

    private static final List<WorkStatus> NOT_NOW = List.of(WorkStatus.COMPLETED, WorkStatus.PAUSED, WorkStatus.BLOCKED, WorkStatus.WAITING);

    private final DailyLogService dailyLog;
    private final TaskItemRepository tasks;
    private final ReminderQuiet quiet;
    private final ReminderSite site;

    ReminderMessage compose(AppUser user, LocalDate today, Words words) {
        List<Section> sections = new ArrayList<>();
        sections.add(new Section(null, List.of(Line.of(nextStep(user, today)
                .map(title -> words.text("return.step", "title", title)).orElseGet(() -> words.text("return.none"))))));
        if (MorningReminder.reportDue(user, today)) {
            // FR-87-29: asked for by the person, so it still comes; in this message, because a morning has one.
            sections.add(new Section(null, List.of(MorningReminder.reportLine(user, words, site))));
        }
        if (quiet.days(user, today) >= ReminderQuiet.LAST_MESSAGE_DAY) {
            sections.add(new Section(null, List.of(Line.of(words.text("return.last")))));
        }
        return new ReminderMessage(words.language(), words.text("subject.return"), words.text("hello", "name", user.getFullName()),
                Line.of(words.text("return.lead")), sections, new Link(words.text("open.catchup"), site.catchUp()),
                words.text("off.note"), null);
    }

    /** FR-87-26 on a phone: the title only when the person wants titles there. */
    ReminderNote note(AppUser user, LocalDate today, Words words) {
        String body = words.text("return.lead");
        if (user.isReminderShowTitles()) {
            body = nextStep(user, today).map(title -> words.text("return.step", "title", title)).orElse(body);
        }
        boolean last = quiet.days(user, today) >= ReminderQuiet.LAST_MESSAGE_DAY;
        return ReminderNote.of(last ? body + " " + words.text("return.last") : body, site.catchUp());
    }

    /** The next dream step, or the shortest open task. */
    private Optional<String> nextStep(AppUser user, LocalDate today) {
        StepRef step = dailyLog.nextDreamStepFor(user.getId(), today);
        if (step != null) {
            return Optional.of(step.title());
        }
        return tasks.findShortestOpen(user.getId(), NOT_NOW, PageRequest.of(0, 1)).stream().findFirst().map(TaskItem::getTitle);
    }
}
