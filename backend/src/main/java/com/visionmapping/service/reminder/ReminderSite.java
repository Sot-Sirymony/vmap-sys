package com.visionmapping.service.reminder;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** V87 (FR-87-03): the app's addresses in a reminder. The older address settings still win when they are set. */
@Component
public class ReminderSite {

    private final String site;
    private final String today;
    private final String week;
    private final String reports;

    public ReminderSite(@Value("${app.reminders.site-url:http://localhost:5173}") String site,
            @Value("${app.reminders.today-url:}") String today,
            @Value("${app.reminders.week-plan-url:}") String week,
            @Value("${app.reminders.reports-url:}") String reports) {
        // FRONTEND_URL may name more than one site for CORS; people get the first.
        String first = site.split(",")[0].trim();
        this.site = first.endsWith("/") ? first.substring(0, first.length() - 1) : first;
        this.today = today.isBlank() ? this.site + "/today" : today;
        this.week = week.isBlank() ? this.site + "/tasks?view=week" : week;
        this.reports = reports.isBlank() ? this.site + "/reports" : reports;
    }

    String today() {
        return today;
    }

    String week() {
        return week;
    }

    String reports() {
        return reports;
    }

    String closeDay() {
        return site + "/today?close=1";
    }

    String dailyLog() {
        return site + "/daily-log";
    }

    String eveningLog() {
        return site + "/daily-log?part=evening";
    }

    String reviews() {
        return site + "/reviews";
    }

    String streamline() {
        return site + "/streamline";
    }

    String account() {
        return site + "/settings/account";
    }
}
