package com.visionmapping.service.reminder;

import com.visionmapping.service.push.PushNotifier.Button;
import com.visionmapping.service.push.PushNotifier.Notice;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import com.visionmapping.util.Copies;
import java.util.List;

/** V87 (FR-87-21, FR-87-22): a reminder as a notification: one line, one address and, for one named item, two buttons. */
record ReminderNote(String body, String url, List<Link> buttons) {

    ReminderNote {
        buttons = Copies.list(buttons);
    }

    static ReminderNote of(String body, String url) {
        return new ReminderNote(body, url, List.of());
    }

    Notice notice(Words words, String topic) {
        return new Notice(words.text("push.title"), body, url, words.language(), topic,
                buttons.stream().map(button -> new Button(button.label(), button.url())).toList());
    }
}
