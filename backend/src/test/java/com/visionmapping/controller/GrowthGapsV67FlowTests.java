package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.reminder.ReminderRunner;
import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.support.PlanFixture.Branch;
import com.visionmapping.support.PlanFixture;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V67 end-to-end (BRD 67 in docs/BRD Sprint 2/BRD_VisionMappingManagementSystem_v70.0.0.md, 67.0.1): extra reading, picking a
 * verse, What happened?, Outcome, the weekly streak and open conflicts, the
 * monthly vision check and Focus next month, the 12-week chart data, reminder
 * hours, Hide the wisdom tools and Growth metrics. Every user's time zone is
 * UTC so "today" is known.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GrowthGapsV67FlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ReminderRunner reminderRunner;

    @MockitoBean
    private ReminderMailer reminderMailer;

    @Test
    void extraReadingIsOfferedOnlyOnTheLastDayOfAShortMonth() throws Exception {
        String token = user("extra");
        // AC-67-01: 28 Feb in a common year offers 29, 30 and 31.
        JsonNode february = read(send(get("/api/daily-log").param("date", "2025-02-28"), token, null).andExpect(status().isOk()));
        assertThat(february.get("chapter").asInt()).isEqualTo(28);
        assertThat(chapters(february)).containsExactly(29, 30, 31);
        assertThat(february.get("extraReading").get(0).get("lines").size()).isPositive();
        // AC-67-03: 29 Feb in a leap year offers 30 and 31.
        assertThat(chapters(read(send(get("/api/daily-log").param("date", "2024-02-29"), token, null)))).containsExactly(30, 31);
        // 30 Apr offers 31 only; AC-67-02: the middle of a month and a 31-day month's end offer nothing.
        assertThat(chapters(read(send(get("/api/daily-log").param("date", "2025-04-30"), token, null)))).containsExactly(31);
        assertThat(chapters(read(send(get("/api/daily-log").param("date", "2025-02-15"), token, null)))).isEmpty();
        assertThat(chapters(read(send(get("/api/daily-log").param("date", "2025-01-31"), token, null)))).isEmpty();
    }

    @Test
    void aPickedVerseKeepsItsPlaceAndShowsItsText() throws Exception {
        String token = user("verse");
        String stranger = user("verse-other");
        // AC-67-04: a picked verse stores chapter and verse and carries the WEB text.
        JsonNode picked = read(send(post("/api/verses"), token, Map.of("reference", "Proverbs 16:3", "ownWords", "Commit my plans",
                "ofTheDay", false, "chapter", 16, "verseNumber", 3)).andExpect(status().isCreated()));
        assertThat(picked.get("chapter").asInt()).isEqualTo(16);
        assertThat(picked.get("verseNumber").asInt()).isEqualTo(3);
        String text = picked.get("verseText").asString();
        assertThat(text).isNotBlank();
        // AC-67-07: the library search matches a word found only in the verse's text.
        String word = longestWord(text);
        send(get("/api/verses").param("q", word), token, null).andExpect(jsonPath("$.length()").value(1));
        // AC-67-05: a reference typed by hand is text only.
        send(put("/api/verses/" + picked.get("id").asLong()), token, Map.of("reference", "Proverbs 3:5", "ownWords", "Trust",
                "ofTheDay", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.chapter").doesNotExist())
                .andExpect(jsonPath("$.verseText").doesNotExist());
        // AC-67-06, BR-67-2: a chapter or verse that does not exist, with a sentence that says how to fix it.
        send(post("/api/verses"), token, Map.of("reference", "Proverbs 32:1", "ownWords", "x", "chapter", 32, "verseNumber", 1))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Proverbs has 31 chapters. Pick a chapter from 1 to 31."));
        send(post("/api/verses"), token, Map.of("reference", "Proverbs 16:99", "ownWords", "x", "chapter", 16, "verseNumber", 99))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.startsWith("Proverbs 16 has ")));
        send(post("/api/verses"), token, Map.of("reference", "Proverbs 16:3", "ownWords", "x", "chapter", 16))
                .andExpect(status().isBadRequest());
        send(get("/api/verses"), stranger, null).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void whatHappenedAndOutcomeAreSavedAndPrivate() throws Exception {
        String token = user("reflect");
        String stranger = user("reflect-other");
        LocalDate today = today();
        // GW-FR-09, AC-67-20: optional, up to 2,000 characters.
        send(put("/api/daily-log/" + today), token, Map.of("applied", "PARTLY", "whatHappened", " I paused before answering "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entry.whatHappened").value("I paused before answering"));
        send(put("/api/daily-log/" + today), token, Map.of("whatHappened", "x".repeat(2001)))
                .andExpect(status().isBadRequest());
        // GW-FR-08, AC-67-19: an Outcome on a resolved entry is optional.
        long entry = id(send(post("/api/growth/relationship-entries"), token, Map.of("person", "Dara",
                "whatHappened", "We disagreed", "status", "OPEN")).andExpect(status().isCreated()));
        send(put("/api/growth/relationship-entries/" + entry), token, Map.of("person", "Dara", "whatHappened", "We disagreed",
                "status", "RESOLVED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").doesNotExist());
        send(put("/api/growth/relationship-entries/" + entry), token, Map.of("person", "Dara", "whatHappened", "We disagreed",
                "status", "RESOLVED", "outcome", "We agreed a weekly call"))
                .andExpect(jsonPath("$.outcome").value("We agreed a weekly call"));
        // Reopening keeps the outcome.
        send(put("/api/growth/relationship-entries/" + entry), token, Map.of("person", "Dara", "whatHappened", "We disagreed",
                "status", "OPEN"))
                .andExpect(jsonPath("$.outcome").value("We agreed a weekly call"));
        // AC-67-33: another user's entry is not found.
        send(put("/api/growth/relationship-entries/" + entry), stranger, Map.of("person", "Dara", "whatHappened", "x",
                "status", "RESOLVED", "outcome", "Mine"))
                .andExpect(status().isNotFound());
    }

    @Test
    void theWeeklySummaryHasTheStreakAndListsOpenConflicts() throws Exception {
        String token = user("weekly");
        LocalDate today = today();
        completeDay(token, today);
        LocalDate logged = today.minusDays(10);
        long open = id(send(post("/api/growth/relationship-entries"), token, Map.of("person", "Sophea", "whatHappened", "Late again",
                "status", "OPEN", "entryDate", logged.toString())).andExpect(status().isCreated()));
        send(post("/api/growth/relationship-entries"), token, Map.of("person", "Vanna", "whatHappened", "Shouted",
                "status", "RESOLVED")).andExpect(status().isCreated());

        // AC-67-21, AC-67-22: the current week shows today's streak and every open conflict with its days open.
        JsonNode week = read(send(get("/api/growth/weekly"), token, null).andExpect(status().isOk()));
        assertThat(week.get("currentWeek").asBoolean()).isTrue();
        assertThat(week.get("streak").asInt()).isEqualTo(1);
        assertThat(week.get("openConflicts").asInt()).isEqualTo(1);
        JsonNode conflict = week.get("openConflictList").get(0);
        assertThat(conflict.get("id").asLong()).isEqualTo(open);
        assertThat(conflict.get("person").asString()).isEqualTo("Sophea");
        assertThat(conflict.get("daysOpen").asInt()).isEqualTo(10);
        // A past week lists it too (BR-08) and is not the current week.
        JsonNode past = read(send(get("/api/growth/weekly").param("weekStart", today.minusWeeks(1).toString()), token, null));
        assertThat(past.get("currentWeek").asBoolean()).isFalse();
        assertThat(past.get("openConflictList").size()).isEqualTo(1);
        // Once resolved it is gone.
        send(put("/api/growth/relationship-entries/" + open), token, Map.of("person", "Sophea", "whatHappened", "Late again",
                "status", "RESOLVED")).andExpect(status().isOk());
        send(get("/api/growth/weekly"), token, null).andExpect(jsonPath("$.openConflictList.length()").value(0));
    }

    @Test
    void theVisionCheckAndFocusNextMonthOpenOnTheMonthsLastDay() throws Exception {
        String token = user("vision");
        LocalDate today = today();
        YearMonth last = YearMonth.from(today).minusMonths(1);
        // AC-67-26: with no current dream there is nothing to check.
        JsonNode none = read(send(get("/api/growth/monthly").param("month", last.toString()), token, null));
        assertThat(none.get("visionCheck").get("dreamId").isNull()).isTrue();
        send(put("/api/growth/monthly/" + last + "/vision"), token, Map.of("stillFits", true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Choose a current dream to review your vision."));

        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        send(put("/api/dreams/" + branch.dreamId() + "/current"), token, null).andExpect(status().isOk());
        // A past month is open (AC-67-25): the choice is recorded with its date, and the last choice wins.
        JsonNode open = read(send(get("/api/growth/monthly").param("month", last.toString()), token, null));
        assertThat(open.get("visionCheck").get("open").asBoolean()).isTrue();
        assertThat(open.get("visionCheck").get("dreamId").asLong()).isEqualTo(branch.dreamId());
        send(put("/api/growth/monthly/" + last + "/vision"), token, Map.of("stillFits", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.visionCheck.stillFits").value(true))
                .andExpect(jsonPath("$.visionCheck.checkedOn").value(today.toString()));
        send(put("/api/growth/monthly/" + last + "/vision"), token, Map.of("stillFits", false))
                .andExpect(jsonPath("$.visionCheck.stillFits").value(false));
        send(put("/api/growth/monthly/" + last + "/focus"), token, Map.of("nextMonthFocus", " Finish the concept note "))
                .andExpect(jsonPath("$.visionCheck.nextMonthFocus").value("Finish the concept note"));
        send(put("/api/growth/monthly/" + last + "/focus"), token, Map.of("nextMonthFocus", "x".repeat(501)))
                .andExpect(status().isBadRequest());

        // AC-67-24: the current month opens on its last day (unless today is that day).
        YearMonth current = YearMonth.from(today);
        JsonNode now = read(send(get("/api/growth/monthly"), token, null));
        assertThat(now.get("visionCheck").get("opensOn").asString()).isEqualTo(current.atEndOfMonth().toString());
        if (today.isBefore(current.atEndOfMonth())) {
            assertThat(now.get("visionCheck").get("open").asBoolean()).isFalse();
            send(put("/api/growth/monthly/" + current + "/vision"), token, Map.of("stillFits", true))
                    .andExpect(status().isBadRequest());
        }
        // The export carries it (GW-NFR-06).
        send(get("/api/account/export"), token, null)
                .andExpect(jsonPath("$.growth.monthlyChecks[0].nextMonthFocus").value("Finish the concept note"));
    }

    @Test
    void theDashboardCoversTwelveWeeksWithCompleteDaysAndTheLongestStreak() throws Exception {
        String token = user("chart");
        LocalDate today = today();
        completeDay(token, today.minusDays(5));
        completeDay(token, today.minusDays(4));
        completeDay(token, today.minusDays(3));
        completeDay(token, today);
        JsonNode dashboard = read(send(get("/api/growth/dashboard"), token, null).andExpect(status().isOk()));
        // AC-67-27: twelve weeks, the current week last, each with its complete days.
        assertThat(dashboard.get("weeks").size()).isEqualTo(12);
        int days = 0;
        for (JsonNode week : dashboard.get("weeks")) {
            days += week.get("completeDays").asInt();
        }
        assertThat(days).isEqualTo(4);
        assertThat(dashboard.get("longestStreak").asInt()).isEqualTo(3);
        assertThat(dashboard.get("streak").asInt()).isEqualTo(1);
    }

    @Test
    void reminderHoursAreTheUsersChoiceAndEachReminderGoesOnceADay() throws Exception {
        when(reminderMailer.isConfigured()).thenReturn(true);
        String email = "v67-hours-" + System.nanoTime() + "@example.com";
        String token = register(email);
        send(get("/api/account/reminders"), token, null)
                .andExpect(jsonPath("$.morningHour").value(8))
                .andExpect(jsonPath("$.eveningHour").value(19))
                .andExpect(jsonPath("$.defaultMorningHour").value(8));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morning", true, "morningHour", 6))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.morningHour").value(6));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morningHour", 24))
                .andExpect(status().isBadRequest());
        LocalDate day = today().plusDays(3);
        clearInvocations(reminderMailer);
        // Here the day before, or the reminders would rest (V87, FR-87-25).
        jdbc.update("update app_users set last_today_visit_at = ? where email = ?",
                java.sql.Timestamp.from(day.minusDays(1).atTime(9, 0).toInstant(ZoneOffset.UTC)), email);
        // AC-67-28: sent at 06:05, not again at 07:05.
        reminderRunner.remindIfDue(userId(email), day.atTime(5, 55).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, never()).send(anyString(), any(), any());
        reminderRunner.remindIfDue(userId(email), day.atTime(6, 5).toInstant(ZoneOffset.UTC));
        reminderRunner.remindIfDue(userId(email), day.atTime(7, 5).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, times(1)).send(eq(email), any(), any());
        // AC-67-29: moving the hour later after today's reminder went sends no second one.
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morningHour", 10))
                .andExpect(status().isOk());
        reminderRunner.remindIfDue(userId(email), day.atTime(10, 5).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, times(1)).send(eq(email), any(), any());

        // AC-67-34: with the wisdom tools hidden, the morning reminder points to Today.
        send(put("/api/growth/settings"), token, Map.of("hideWisdom", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hideWisdom").value(true));
        clearInvocations(reminderMailer);
        // Here the day before, or the reminders would rest (V87, FR-87-25).
        jdbc.update("update app_users set last_today_visit_at = ? where email = ?",
                java.sql.Timestamp.from(day.minusDays(1).atTime(9, 0).toInstant(ZoneOffset.UTC)), email);
        reminderRunner.remindIfDue(userId(email), day.plusDays(1).atTime(10, 5).toInstant(ZoneOffset.UTC));
        ArgumentCaptor<ReminderMail> body = ArgumentCaptor.forClass(ReminderMail.class);
        verify(reminderMailer).send(eq(email), body.capture(), any());
        assertThat(body.getValue().text()).contains("Today: choose your top 3").doesNotContain("Daily Log");
        // AC-67-35: turning it off changes nothing else.
        send(put("/api/growth/settings"), token, Map.of()).andExpect(jsonPath("$.hideWisdom").value(true));
        send(put("/api/growth/settings"), token, Map.of("hideWisdom", false)).andExpect(jsonPath("$.hideWisdom").value(false));
        send(get("/api/growth/settings"), token, null).andExpect(jsonPath("$.hideWisdom").value(false));
    }

    @Test
    void growthMetricsHoldAnonymousFiguresWithATenUserFloor() throws Exception {
        // AC-67-30: a user without View growth metrics is refused.
        String plain = user("metrics-plain");
        send(get("/api/admin/growth-metrics"), plain, null).andExpect(status().isForbidden());

        String adminEmail = "v67-metrics-admin-" + System.nanoTime() + "@example.com";
        String admin = register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);

        // AC-67-31: a month nobody used has too few users for every figure.
        JsonNode empty = read(send(get("/api/admin/growth-metrics").param("month", "1999-03"), admin, null).andExpect(status().isOk()));
        for (JsonNode metric : empty.get("sections").get(0).get("metrics")) {
            assertThat(metric.get("tooFew").asBoolean()).as(metric.get("key").asString()).isTrue();
            assertThat(metric.get("value").isNull()).isTrue();
        }

        // AC-67-32: twelve users in February 2001, signed up in November 2000 (90 to 120 days before its end).
        List<Long> users = new ArrayList<>();
        List<String> emails = new ArrayList<>();
        for (int index = 0; index < 12; index++) {
            String email = "v67-metrics-" + index + "-" + System.nanoTime() + "@example.com";
            register(email);
            emails.add(email);
            long id = userId(email);
            users.add(id);
            jdbc.update("update app_users set created_at = ? where id = ?", Timestamp.valueOf(LocalDateTime.of(2000, 11, 15, 9, 0)), id);
        }
        LocalDate monday = LocalDate.of(2001, 2, 5);
        for (int index = 0; index < 12; index++) {
            // Half have five complete days in the week of 5 Feb, half have one; each takes five minutes.
            int days = index < 6 ? 5 : 1;
            for (int day = 0; day < days; day++) {
                insertCompleteDay(users.get(index), monday.plusDays(day), 300);
            }
        }
        String body = send(get("/api/admin/growth-metrics").param("month", "2001-02"), admin, null)
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        // No names, emails or ids leave the report.
        for (String email : emails) {
            assertThat(body).doesNotContain(email);
        }
        assertThat(body).doesNotContain("V67 User");
        JsonNode report = objectMapper.readTree(body);
        assertThat(report.get("month").asString()).isEqualTo("2001-02");
        assertThat(report.get("activeUsers").asInt()).isEqualTo(12);
        JsonNode wisdom = report.get("sections").get(0);
        assertThat(wisdom.get("key").asString()).isEqualTo("wisdom");
        assertThat(metric(wisdom, "habit").get("value").asDouble()).isEqualTo(50.0);
        assertThat(metric(wisdom, "habit").get("met").asBoolean()).isFalse();
        assertThat(metric(wisdom, "rightThings").get("tooFew").asBoolean()).isTrue();
        assertThat(metric(wisdom, "reflection").get("value").asDouble()).isZero();
        assertThat(metric(wisdom, "routineTime").get("value").asDouble()).isEqualTo(5.0);
        assertThat(metric(wisdom, "routineTime").get("met").asBoolean()).isTrue();
        JsonNode shared = report.get("sections").get(2);
        assertThat(shared.get("key").asString()).isEqualTo("shared");
        assertThat(metric(shared, "retention").get("value").asDouble()).isEqualTo(100.0);
        assertThat(metric(shared, "retention").get("base").asInt()).isEqualTo(12);

        send(get("/api/admin/growth-metrics").param("month", "Feb"), admin, null).andExpect(status().isBadRequest());
        send(get("/api/admin/growth-metrics"), admin, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value(YearMonth.now(ZoneOffset.UTC).minusMonths(1).toString()));
    }

    // ---- helpers ----

    private void completeDay(String token, LocalDate day) throws Exception {
        send(post("/api/verses"), token, Map.of("reference", "Proverbs " + day.getDayOfMonth() + ":1", "ownWords", "Start well",
                "ofTheDay", true, "verseDate", day.toString())).andExpect(status().isCreated());
        send(put("/api/daily-log/" + day), token, Map.of("readDone", true, "actionText", "Act", "applied", "YES"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.complete").value(true));
    }

    private void insertCompleteDay(long userId, LocalDate day, int seconds) {
        Timestamp now = Timestamp.valueOf(LocalDateTime.now());
        jdbc.update("insert into verses (user_id, reference, own_words, of_the_day, verse_date, archived, created_at, updated_at) "
                + "values (?, 'Proverbs 1:1', 'x', true, ?, false, ?, ?)", userId, Date.valueOf(day), now, now);
        jdbc.update("insert into daily_entries (user_id, entry_date, chapter, read_done, action_text, step_done, applied, "
                + "routine_seconds, created_at, updated_at) values (?, ?, ?, true, 'Act', false, 'YES', ?, ?, ?)",
                userId, Date.valueOf(day), day.getDayOfMonth(), seconds, now, now);
    }

    private static List<Integer> chapters(JsonNode log) {
        List<Integer> chapters = new ArrayList<>();
        log.get("extraReading").forEach(chapter -> chapters.add(chapter.get("chapter").asInt()));
        return chapters;
    }

    private static JsonNode metric(JsonNode section, String key) {
        for (JsonNode metric : section.get("metrics")) {
            if (key.equals(metric.get("key").asString())) {
                return metric;
            }
        }
        throw new AssertionError("No metric " + key);
    }

    private static String longestWord(String text) {
        String longest = "";
        for (String word : text.split("[^A-Za-z]+")) {
            if (word.length() > longest.length()) {
                longest = word;
            }
        }
        return longest.toLowerCase();
    }

    private String user(String prefix) throws Exception {
        String token = register("v67-" + prefix + "-" + System.nanoTime() + "@example.com");
        send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "UTC")).andExpect(status().isOk());
        return token;
    }

    private String register(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V67 User", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private long userId(String email) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private long id(ResultActions result) throws Exception {
        return read(result).get("id").asLong();
    }
}
