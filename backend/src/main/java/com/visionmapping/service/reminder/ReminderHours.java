package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import lombok.Getter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** V67 (GW-FR-13, D-67-7): the person's own hours, or the server's defaults. */
@Getter
@Component
public class ReminderHours {

    private final int defaultMorning;
    private final int defaultEvening;

    public ReminderHours(@Value("${app.reminders.send-hour:8}") int defaultMorning,
            @Value("${app.reminders.evening-hour:19}") int defaultEvening) {
        this.defaultMorning = defaultMorning;
        this.defaultEvening = defaultEvening;
    }

    public int morning(AppUser user) {
        return user.getReminderMorningHour() == null ? defaultMorning : user.getReminderMorningHour();
    }

    public int evening(AppUser user) {
        return user.getReminderEveningHour() == null ? defaultEvening : user.getReminderEveningHour();
    }
}
