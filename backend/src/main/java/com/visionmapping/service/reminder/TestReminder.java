package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** FR-77 and V87: the test a person sends themselves, in their language and with the same layout as a real reminder. */
@Component
@RequiredArgsConstructor
public class TestReminder {

    private final ReminderMailer mailer;
    private final ReminderTexts texts;
    private final ReminderSite site;

    public void email(AppUser user) {
        Words words = texts.in(user.getLanguage());
        ReminderMessage message = new ReminderMessage(words.language(), words.text("test.subject"),
                words.text("hello", "name", user.getFullName()), Line.of(words.text("test.body")), List.of(),
                new Link(words.text("open.today"), site.today()), words.text("test.note"), null);
        mailer.send(user.remindersGoTo(), ReminderMailLayout.render(message, null), state -> { });
    }
}
