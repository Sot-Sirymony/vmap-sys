package com.visionmapping.service.reminder;

import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.web.ApiPaths;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** V87 (FR-87-03): the app's addresses in a reminder. The older address settings still win when they are set. */
@Component
public class ReminderSite {

    private final String site;
    private final String today;
    private final String week;
    private final String reports;
    private final String api;

    public ReminderSite(@Value("${app.reminders.site-url:http://localhost:5173}") String site,
            @Value("${app.reminders.today-url:}") String today,
            @Value("${app.reminders.week-plan-url:}") String week,
            @Value("${app.reminders.reports-url:}") String reports,
            @Value("${app.reminders.api-url:http://localhost:8080}") String api) {
        // FRONTEND_URL may name more than one site for CORS; people get the first.
        String first = site.split(",")[0].trim();
        this.site = withoutSlash(first);
        this.api = withoutSlash(api.trim());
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

    String catchUp() {
        return site + "/today?catchup=1";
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

    String record(Kind kind, Long id) {
        return site + (kind == Kind.TASK ? "/tasks/" : "/steps/") + id;
    }

    /** The token stands after the #, which browsers never send to a server, so it is in no web server's log (NFR-87-01). */
    String action(String token) {
        return site + "/reminder#" + token;
    }

    /** Mail programs post here from their own unsubscribe button, so it is this server's address, not the app's. */
    String unsubscribe(String token) {
        return api + ApiPaths.V1 + "/public/reminder-links/" + token + "/unsubscribe";
    }

    private static String withoutSlash(String address) {
        return address.endsWith("/") ? address.substring(0, address.length() - 1) : address;
    }
}
