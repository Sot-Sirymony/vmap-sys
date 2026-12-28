package com.visionmapping.service.push;

import com.visionmapping.config.AsyncConfig;
import com.visionmapping.entity.PushDevice;
import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.repository.PushDeviceRepository;
import com.visionmapping.util.Copies;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/** V87 (FR-87-20, FR-87-23): shows one notification on every device of a person, and notes devices that no longer exist. */
@Component
@RequiredArgsConstructor
public class PushNotifier {

    /** What the service worker shows. The topic replaces an older one that was not seen yet. */
    public record Notice(String title, String body, String url, String language, String topic, List<Button> buttons) {

        public Notice {
            buttons = Copies.list(buttons);
        }
    }

    public record Button(String title, String url) {
    }

    private final PushDeviceRepository devices;
    private final WebPushSender sender;
    private final WebPushKeys keys;
    private final ObjectMapper json;
    private final Clock clock;

    public boolean isConfigured() {
        return keys.isConfigured();
    }

    /** SENT when at least one device got it, SKIPPED when there is no device to send to. */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void send(Long userId, Notice notice, Consumer<ReminderSendState> done) {
        ReminderSendState state = ReminderSendState.FAILED;
        try {
            state = deliver(userId, notice);
        } finally {
            done.accept(state);
        }
    }

    private ReminderSendState deliver(Long userId, Notice notice) {
        byte[] message = json.writeValueAsBytes(notice);
        boolean sent = false;
        boolean failed = false;
        for (PushDevice device : devices.findByUser_IdAndStoppedAtIsNullOrderByCreatedAtAscIdAsc(userId)) {
            switch (sender.send(device, message, notice.topic())) {
                case SENT -> sent = true;
                // V118 (FR-118-20): kept for 30 days, so the person sees which device went quiet.
                case GONE -> devices.stop(device.getId(), Instant.now(clock));
                case FAILED -> failed = true;
            }
        }
        if (sent) {
            return ReminderSendState.SENT;
        }
        return failed ? ReminderSendState.FAILED : ReminderSendState.SKIPPED;
    }
}
