package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.ReminderSettingsResponse.TestResult;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.push.PushNotifier;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderTexts.Words;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** FR-77 and V87: the test a person sends themselves, in their language and with the same layout as a real reminder. */
@Component
@RequiredArgsConstructor
public class TestReminder {

    private final ReminderMailer mailer;
    private final PushNotifier notifier;
    private final ReminderTexts texts;
    private final ReminderSite site;

    @Value("${app.reminders.test-wait:10s}")
    private Duration wait;

    /** FR-87-24: sends to each chosen place and says for each how it went. */
    public TestResult send(AppUser user) {
        Words words = texts.in(user.getLanguage());
        CompletableFuture<ReminderSendState> email = new CompletableFuture<>();
        CompletableFuture<ReminderSendState> device = new CompletableFuture<>();
        if (user.getReminderPlace().email()) {
            mailer.send(user.remindersGoTo(), ReminderMailLayout.render(message(user, words), null), email::complete);
        }
        if (user.getReminderPlace().device()) {
            notifier.send(user.getId(), ReminderNote.of(words.text("test.push"), site.today()).notice(words, "test"), device::complete);
        }
        long until = System.nanoTime() + wait.toNanos();
        return new TestResult(user.getReminderPlace().email() ? result(email, until, "NOT_SET_UP") : null,
                user.getReminderPlace().device() ? result(device, until, notifier.isConfigured() ? "NO_DEVICE" : "NOT_SET_UP") : null);
    }

    private ReminderMessage message(AppUser user, Words words) {
        return new ReminderMessage(words.language(), words.text("test.subject"),
                words.text("hello", "name", user.getFullName()), Line.of(words.text("test.body")), List.of(),
                new Link(words.text("open.today"), site.today()), words.text("test.note"), null);
    }

    private static String result(CompletableFuture<ReminderSendState> sent, long until, String skipped) {
        try {
            ReminderSendState state = sent.get(Math.max(0, until - System.nanoTime()), TimeUnit.NANOSECONDS);
            return state == ReminderSendState.SKIPPED ? skipped : state.name();
        } catch (TimeoutException exception) {
            return "ON_ITS_WAY";
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return "ON_ITS_WAY";
        } catch (ExecutionException exception) {
            return ReminderSendState.FAILED.name();
        }
    }
}
