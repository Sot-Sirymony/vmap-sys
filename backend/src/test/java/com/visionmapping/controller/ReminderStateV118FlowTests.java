package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.service.mail.ReminderMail;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** V118 WP4 (FR-118-18 to FR-118-29): what became of a reminder, a pause, and fewer reminders with one press. */
class ReminderStateV118FlowTests extends ReminderFlowSupport {

    @BeforeEach
    void theMailArrives() {
        answer(ReminderSendState.SENT);
    }

    /** FR-118-18, AC-118-15. */
    @Test
    void theCardKnowsTheLastReminder() throws Exception {
        assertThat(settings().get("last").isNull()).isTrue();
        dueToday();
        remindersOn(token, Map.of("enabled", true));
        assertThat(settings().get("last").isNull()).isTrue();

        run(at(9));
        JsonNode last = settings().get("last");
        assertThat(last.get("result").asString()).isEqualTo("SENT");
        assertThat(last.at("/places/0").asString()).isEqualTo("EMAIL");
        assertThat(last.get("reasons").isEmpty()).isTrue();
        assertThat(Instant.parse(last.get("at").asString())).isBeforeOrEqualTo(Instant.now().plusSeconds(1));
    }

    @Test
    void aReminderThatDidNotArriveSaysWhy() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true));
        answer(ReminderSendState.FAILED);
        run(at(9));
        assertThat(settings().at("/last/result").asString()).isEqualTo("FAILED");
        assertThat(settings().at("/last/reasons/0").asString()).isEqualTo("MAIL_NOT_TAKEN");

        startOver();
        answer(ReminderSendState.SKIPPED);
        run(at(9));
        assertThat(settings().at("/last/reasons/0").asString()).isEqualTo("NO_MAIL_SERVER");

        startOver();
        remindersOn(token, Map.of("enabled", true, "place", "DEVICE"));
        run(at(9));
        // The devices are told on another thread.
        await().atMost(Duration.ofSeconds(5)).untilAsserted(() -> assertThat(settings().at("/last/reasons/0").asString()).isEqualTo("NO_DEVICE"));
    }

    /** FR-118-19: a quiet day and a rest are no failures. */
    @Test
    void aQuietDayAndARestAreSaid() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        jdbc.update("update app_users set streamline_nudges_enabled = false where email = ?", email);
        run(at(9));
        verify(mailer, never()).send(anyString(), any(), any());
        assertThat(settings().at("/last/result").asString()).isEqualTo("NOTHING_TO_SAY");

        startOver();
        jdbc.update("update app_users set reminder_quiet = true, last_today_visit_at = ?, created_at = ? where email = ?",
                java.sql.Timestamp.from(Instant.now().minus(30, ChronoUnit.DAYS)), java.sql.Timestamp.from(Instant.now().minus(60, ChronoUnit.DAYS)), email);
        assertThat(settings().at("/last/result").asString()).isEqualTo("RESTING");
    }

    /** FR-118-21, AC-118-17: one failed day is no news, two in a row are. */
    @Test
    void twoFailedDaysAreSaidOnToday() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true));
        failedOn(TODAY.minusDays(1));
        assertThat(notArriving()).isFalse();
        failedOn(TODAY);
        assertThat(notArriving()).isTrue();
        jdbc.update("update reminder_sends set state = 'SENT', reason = null where user_id = ? and reminder_day = ?", userId(email), TODAY);
        assertThat(notArriving()).isFalse();
        jdbc.update("update reminder_sends set state = 'FAILED', reminder_day = dateadd('DAY', -20, reminder_day) where user_id = ?", userId(email));
        assertThat(notArriving()).isFalse();
    }

    /** FR-118-24, AC-118-19: closed or answered, either is enough. */
    @Test
    void theEveningIsSilentOnceTheDayIsClosedOrAnswered() throws Exception {
        remindersOn(token, Map.of("enabled", false, "evening", true));
        assertThat(sentAt(email, at(19)).text()).contains("https://vms.example/today?close=1");

        startOver();
        send(post("/api/reviews"), token, Map.of("reviewType", "DAILY", "reviewDate", TODAY.atTime(18, 0).toString(), "summary", "Fine"))
                .andExpect(status().isCreated());
        clearInvocations(mailer);
        run(at(19));
        verify(mailer, never()).send(anyString(), any(), any());

        startOver();
        jdbc.update("update reviews set archived = true where user_id = ?", userId(email));
        send(put("/api/daily-log/" + TODAY), token, Map.of("applied", "YES", "lesson", "Patience")).andExpect(status().is2xxSuccessful());
        run(at(19));
        verify(mailer, never()).send(anyString(), any(), any());
    }

    /** FR-118-27, AC-118-21: one press for this kind, and Undo. */
    @Test
    void onlyThisKindKeepsTheOthers() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true, "morning", true, "evening", true, "reportReminder", "WEEKLY", "reportReminderDay", 3));
        String evening = off(eveningMail());
        assertThat(look(evening).get("kind").asString()).isEqualTo("EVENING");
        assertThat(settings().get("evening").asBoolean()).isTrue();

        JsonNode pressed = press(evening, "KIND");
        assertThat(pressed.get("state").asString()).isEqualTo("DONE");
        assertThat(pressed.get("choice").asString()).isEqualTo("KIND");
        assertThat(settings().get("evening").asBoolean()).isFalse();
        assertThat(settings().get("enabled").asBoolean()).isTrue();
        assertThat(counted("LESS")).isEqualTo(1);

        assertThat(undo(evening).get("state").asString()).isEqualTo("UNDONE");
        assertThat(settings().get("evening").asBoolean()).isTrue();
        assertThat(counted("LESS")).isZero();
    }

    @Test
    void aMorningGivenUpKeepsTheEveningAndTheReport() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true, "morning", true, "evening", true, "planWeek", true, "reportReminder", "WEEKLY", "reportReminderDay", 3));
        String morning = off(sentAt(email, at(9)));
        assertThat(look(morning).get("kind").asString()).isEqualTo("MORNING");
        press(morning, "KIND");
        JsonNode now = settings();
        assertThat(now.get("enabled").asBoolean()).isFalse();
        assertThat(now.get("morning").asBoolean()).isFalse();
        assertThat(now.get("planWeek").asBoolean()).isFalse();
        assertThat(now.get("evening").asBoolean()).isTrue();
        assertThat(now.get("reportReminder").asString()).isEqualTo("WEEKLY");
    }

    /** FR-118-27, FR-118-28, AC-118-22: a week without anything, then everything again. */
    @Test
    void aPauseStopsEveryKindAndEndsByItself() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true, "evening", true));
        String link = off(sentAt(email, at(9)));
        JsonNode paused = press(link, "PAUSE");
        assertThat(paused.get("pausedUntil").asString()).isEqualTo(TODAY.plusDays(7).toString());
        assertThat(settings().get("pausedUntil").asString()).isEqualTo(TODAY.plusDays(7).toString());
        clearInvocations(mailer);
        run(at(19));
        run(TODAY.plusDays(6).atTime(20, 0).toInstant(ZoneOffset.UTC));
        verify(mailer, never()).send(anyString(), any(), any());
        assertThat(sentAt(email, TODAY.plusDays(7).atTime(9, 0).toInstant(ZoneOffset.UTC)).text()).contains("Fewer or no reminders");

        assertThat(undo(link).get("state").asString()).isEqualTo("UNDONE");
        assertThat(settings().get("pausedUntil").isNull()).isTrue();
    }

    @Test
    void aPauseIsSetAndEndedOnTheCard() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true, "pausedUntil", TODAY.plusDays(7).toString()));
        assertThat(settings().get("pausedUntil").asString()).isEqualTo(TODAY.plusDays(7).toString());
        // Another change on the card keeps it.
        remindersOn(token, Map.of("enabled", true, "evening", true));
        assertThat(settings().get("pausedUntil").isNull()).isFalse();
        run(at(9));
        verify(mailer, never()).send(anyString(), any(), any());
        remindersOn(token, Map.of("enabled", true, "pausedUntil", TODAY.toString()));
        assertThat(settings().get("pausedUntil").isNull()).isTrue();
        run(at(9));
        verify(mailer).send(eq(email), any(), any());

        send(put("/api/account/reminders"), token, Map.of("enabled", true, "timeZone", "UTC", "pausedUntil", TODAY.plusDays(90).toString()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Reminders can be paused for at most 31 days."));
    }

    /** FR-118-29, AC-118-23: a link from before V118 has no kind and turns off all when it is pressed without a choice. */
    @Test
    void anOldLinkTurnsOffAll() throws Exception {
        dueToday();
        remindersOn(token, Map.of("enabled", true, "evening", true));
        String link = off(sentAt(email, at(9)));
        jdbc.update("update reminder_links set message_kind = null where user_id = ?", userId(email));
        assertThat(look(link).get("kind").isNull()).isTrue();
        assertThat(press(link, "KIND").get("state").asString()).isEqualTo("REFUSED");
        assertThat(press(link, null).get("state").asString()).isEqualTo("DONE");
        assertThat(settings().get("enabled").asBoolean()).isFalse();
        assertThat(settings().get("evening").asBoolean()).isFalse();
    }

    private void dueToday() throws Exception {
        task(step(TODAY.plusDays(30)), "Call the bank", TODAY, "HIGH");
    }

    private void startOver() {
        jdbc.update("delete from reminder_sends where user_id = ?", userId(email));
        jdbc.update("update app_users set last_reminder_on = null where email = ?", email);
    }

    private ReminderMail eveningMail() {
        run(at(9));
        jdbc.update("delete from reminder_sends where kind = 'EVENING' and user_id = ?", userId(email));
        return sentAt(email, at(19));
    }

    private void failedOn(LocalDate day) {
        jdbc.update("insert into reminder_sends (user_id, reminder_day, kind, channel, state, reason, tries, created_at, updated_at) "
                + "values (?, ?, 'MORNING', 'EMAIL', 'FAILED', 'MAIL_NOT_TAKEN', 3, now(), now())", userId(email), day);
    }

    private int counted(String kind) {
        return jdbc.queryForObject("select count(*) from reminder_sends where user_id = ? and kind = ?", Integer.class, userId(email), kind);
    }

    private JsonNode settings() throws Exception {
        return json(mockMvc.perform(get("/api/account/reminders").header("Authorization", "Bearer " + token)));
    }

    private boolean notArriving() throws Exception {
        return json(mockMvc.perform(get("/api/reminders/devices").header("Authorization", "Bearer " + token))).get("notArriving").asBoolean();
    }

    private static String off(ReminderMail mail) {
        Matcher found = Pattern.compile("Fewer or no reminders: https://vms\\.example/reminder#([\\w-]{43})").matcher(mail.text());
        assertThat(found.find()).as(mail.text()).isTrue();
        return found.group(1);
    }

    private JsonNode look(String link) throws Exception {
        return json(mockMvc.perform(get("/api/public/reminder-links/" + link).header("X-Forwarded-For", address())));
    }

    private JsonNode press(String link, String choice) throws Exception {
        return json(mockMvc.perform(post("/api/public/reminder-links/" + link + (choice == null ? "" : "?choice=" + choice))
                .header("X-Forwarded-For", address())));
    }

    private JsonNode undo(String link) throws Exception {
        return json(mockMvc.perform(post("/api/public/reminder-links/" + link + "/undo").header("X-Forwarded-For", address())));
    }

    private static String address() {
        return "10.118." + (System.nanoTime() >> 8 & 255) + "." + (System.nanoTime() & 255);
    }

    private JsonNode json(org.springframework.test.web.servlet.ResultActions answer) throws Exception {
        return objectMapper.readTree(answer.andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }
}
