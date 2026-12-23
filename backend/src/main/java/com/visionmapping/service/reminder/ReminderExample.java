package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.ReminderExampleResponse;
import com.visionmapping.dto.response.ReminderExampleResponse.Line;
import com.visionmapping.dto.response.ReminderExampleResponse.Section;
import com.visionmapping.entity.AppUser;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import com.visionmapping.util.UserScope;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V87 (FR-87-31): See an example. It sends nothing, makes no links and asks no AI. */
@Service
@RequiredArgsConstructor
public class ReminderExample {

    private final MorningReminder morning;
    private final ReminderTexts texts;
    private final UserScope userScope;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ReminderExampleResponse tomorrow() {
        AppUser user = userScope.currentUser();
        Words words = texts.in(user.getLanguage());
        LocalDate tomorrow = LocalDate.now(clock.withZone(ReminderLinkActions.zone(user))).plusDays(1);
        return morning.example(user, tomorrow, words).map(message -> new ReminderExampleResponse(false, message.language(), message.subject(),
                        message.greeting(), message.lead().text(), message.sections().stream().map(ReminderExample::section).toList(),
                        message.main().label()))
                .orElseGet(() -> new ReminderExampleResponse(true, words.language(), null, null, null, List.of(), null));
    }

    private static Section section(ReminderMessage.Section section) {
        return new Section(section.heading(), section.lines().stream()
                .map(line -> new Line(line.text(), line.links().stream().map(Link::label).toList())).toList());
    }
}
