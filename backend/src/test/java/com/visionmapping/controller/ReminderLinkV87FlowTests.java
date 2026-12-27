package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.mail.ReminderMail;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

/** V87 Phase 3 (FR-87-10 to FR-87-16): Done, Move to tomorrow and Turn off from the message, without signing in. */
class ReminderLinkV87FlowTests extends ReminderFlowSupport {

    private static final String LINKS = "/api/v1/public/reminder-links/";

    /** AC-87-05, AC-87-06 and AC-87-07: opening changes nothing, one press does, Undo puts it back, and it works once. */
    @Test
    void doneNeedsThePressAndCanBeUndone() throws Exception {
        long task = task(step(TODAY.plusDays(30)), "Draft the title", TODAY, "HIGH");
        jdbc.update("update task_items set status = 'IN_PROGRESS', progress_percent = 40 where id = ?", task);
        String link = link(mail(), "Done");

        JsonNode page = open(link);
        assertThat(page.get("state").asString()).isEqualTo("READY");
        assertThat(page.get("title").asString()).isEqualTo("Draft the title");
        assertThat(page.get("openPath").asString()).isEqualTo("/tasks/" + task);
        assertThat(taskStatus(task)).isEqualTo("IN_PROGRESS");

        assertThat(press(link).get("state").asString()).isEqualTo("DONE");
        assertThat(taskStatus(task)).isEqualTo("COMPLETED");
        assertThat(press(link).get("state").asString()).isEqualTo("USED");

        assertThat(undo(link).get("state").asString()).isEqualTo("UNDONE");
        assertThat(jdbc.queryForMap("select status, progress_percent from task_items where id = ?", task))
                .containsEntry("status", "IN_PROGRESS").extractingByKey("progress_percent").hasToString("40.00");
        assertThat(undo(link).get("state").asString()).isEqualTo("TOO_LATE_TO_UNDO");
    }

    /** AC-87-08 and BR-87-4: tomorrow is the day after the press, and being past the step's date is said, not refused. */
    @Test
    void moveGoesToTheDayAfterThePress() throws Exception {
        long task = task(step(TODAY), "Late work", TODAY.minusDays(2), "HIGH");
        send(put("/api/daily-plan/" + TODAY + "/focus"), token, Map.of("items", List.of(Map.of("kind", "TASK", "id", task))));
        String link = link(mail(), "Move to tomorrow");

        JsonNode moved = press(link);

        assertThat(moved.get("state").asString()).isEqualTo("DONE");
        assertThat(moved.get("pastStepDate").asBoolean()).isTrue();
        assertThat(due(task)).isEqualTo(TODAY.plusDays(1).toString());
        assertThat(focusCount()).isZero();
        assertThat(undo(link).get("state").asString()).isEqualTo("UNDONE");
        assertThat(due(task)).isEqualTo(TODAY.minusDays(2).toString());
        assertThat(focusCount()).isEqualTo(1);
    }

    /** V112 (FR-112-34, AC-112-17): the same link also moves to next Monday, and Undo works. */
    @Test
    void movesToNextMondayAndCanBeUndone() throws Exception {
        long task = task(step(TODAY.plusDays(30)), "Late work", TODAY.minusDays(2), "HIGH");
        String link = link(mail(), "Move to tomorrow");

        assertThat(read(post(LINKS + link + "?nextMonday=true")).get("state").asString()).isEqualTo("DONE");
        assertThat(due(task)).isEqualTo(TODAY.with(java.time.temporal.TemporalAdjusters.next(java.time.DayOfWeek.MONDAY)).toString());
        assertThat(undo(link).get("state").asString()).isEqualTo("UNDONE");
        assertThat(due(task)).isEqualTo(TODAY.minusDays(2).toString());
    }

    /** FR-87-11: a step without tasks can be done and moved; one with tasks has Open only. */
    @Test
    void aStepWithTasksHasOnlyOpen() throws Exception {
        long step = step(TODAY);
        ReminderMail mail = mail();
        assertThat(press(link(mail, "Move to tomorrow")).get("state").asString()).isEqualTo("DONE");
        String moved = link(mail, "Done");
        assertThat(open(moved).get("state").asString()).isEqualTo("ITEM_MOVED");
        assertThat(undo(link(mail, "Move to tomorrow")).get("state").asString()).isEqualTo("UNDONE");
        assertThat(press(moved).get("state").asString()).isEqualTo("DONE");
        assertThat(undo(moved).get("state").asString()).isEqualTo("UNDONE");
        assertThat(jdbc.queryForObject("select status from vision_steps where id = ?", String.class, step)).isEqualTo("NOT_STARTED");

        task(step, "Inside", TODAY.plusDays(9), "LOW");
        String text = sentAt(email, at(9).plus(1, ChronoUnit.DAYS)).text();
        assertThat(text).contains("Open: https://vms.example/steps/" + step).doesNotContain("Done: ", "Move to tomorrow: ");
    }

    /** AC-87-07: why a link no longer works, and that nothing changes. */
    @Test
    void aLinkThatEndedSaysWhy() throws Exception {
        long step = step(TODAY.plusDays(30));
        long task = task(step, "One", TODAY, "HIGH");
        String link = link(mail(), "Done");
        String hash = jdbc.queryForObject("select token_hash from reminder_links where action = 'DONE' and user_id = ?", String.class, userId(email));
        assertThat(hash).hasSize(64).isNotEqualTo(link);

        jdbc.update("update task_items set archived = true where id = ?", task);
        assertThat(press(link).get("state").asString()).isEqualTo("ITEM_GONE");
        jdbc.update("update task_items set archived = false, status = 'COMPLETED' where id = ?", task);
        assertThat(press(link).get("state").asString()).isEqualTo("ITEM_DONE");
        jdbc.update("update task_items set status = 'NOT_STARTED' where id = ?", task);
        remindersOn(token, Map.of("enabled", false));
        assertThat(press(link).get("state").asString()).isEqualTo("REMINDERS_OFF");
        remindersOn(token, Map.of("enabled", true));
        jdbc.update("update app_users set status = 'DISABLED' where id = ?", userId(email));
        assertThat(press(link).get("state").asString()).isEqualTo("UNKNOWN");
        jdbc.update("update app_users set status = 'ACTIVE' where id = ?", userId(email));
        jdbc.update("update reminder_links set expires_at = ? where token_hash = ?", java.sql.Timestamp.from(Instant.now().minusSeconds(1)), hash);
        JsonNode ended = press(link);
        assertThat(ended.get("state").asString()).isEqualTo("EXPIRED");
        assertThat(ended.get("title").isNull()).isTrue();
        assertThat(press("no-such-token").get("state").asString()).isEqualTo("UNKNOWN");
        assertThat(taskStatus(task)).isEqualTo("NOT_STARTED");
    }

    /** FR-87-13: Undo never overwrites a newer change, and ends after ten minutes. */
    @Test
    void undoLeavesNewerChangesAlone() throws Exception {
        long step = step(TODAY.plusDays(30));
        long first = task(step, "First", TODAY, "HIGH");
        String link = link(mail(), "Move to tomorrow");
        press(link);
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.plusDays(5), first);
        assertThat(undo(link).get("state").asString()).isEqualTo("TOO_LATE_TO_UNDO");
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.plusDays(1), first);
        jdbc.update("update reminder_links set used_at = ? where used_at is not null and user_id = ?",
                java.sql.Timestamp.from(Instant.now().minus(11, ChronoUnit.MINUTES)), userId(email));
        assertThat(undo(link).get("state").asString()).isEqualTo("TOO_LATE_TO_UNDO");
        assertThat(due(first)).isEqualTo(TODAY.plusDays(1).toString());
    }

    /** FR-87-14: what the app refuses is refused here, in its own words, and the link stays usable. */
    @Test
    void aRefusedChangeSaysWhy() throws Exception {
        long step = step(TODAY);
        String link = link(mail(), "Done");
        jdbc.update("update vision_steps set is_complex = true where id = ?", step);
        JsonNode refused = press(link);
        assertThat(refused.get("state").asString()).isEqualTo("REFUSED");
        assertThat(refused.get("reason").asString()).isNotBlank();
        assertThat(refused.get("openPath").asString()).isEqualTo("/steps/" + step);
        jdbc.update("update vision_steps set is_complex = false where id = ?", step);
        assertThat(press(link).get("state").asString()).isEqualTo("DONE");
    }

    /** AC-87-13: off after one press, also from the mail program's own button; other people keep theirs. */
    @Test
    void turnOffWorksWithoutSigningIn() throws Exception {
        reviewDue(token);
        String other = "v87-other-" + System.nanoTime() + "@example.com";
        remindersOn(registerWithADream(other), Map.of("enabled", true));
        remindersOn(token, Map.of("enabled", true, "evening", true, "planWeek", true, "reportReminder", "WEEKLY", "reportReminderDay", 3));
        ReminderMail mail = sentAt(email, at(9));
        String link = link(mail, "Turn off these reminders");
        assertThat(mail.unsubscribeUrl()).isEqualTo("https://api.example" + LINKS + link + "/unsubscribe");

        assertThat(open(link).get("action").asString()).isEqualTo("TURN_OFF");
        mockMvc.perform(get(LINKS + link + "/unsubscribe")).andExpect(status().isSeeOther())
                .andExpect(header().string("Location", "https://vms.example/reminder#" + link));
        assertThat(remindersOf(email)).containsEntry("reminders_enabled", true);

        press(link);
        assertThat(remindersOf(email)).containsEntry("reminders_enabled", false).containsEntry("reminder_evening", false)
                .containsEntry("reminder_plan_week", false).containsEntry("report_reminder", "NONE");
        assertThat(remindersOf(other)).containsEntry("reminders_enabled", true);
        clearInvocations(mailer);
        run(at(19));
        verify(mailer, never()).send(anyString(), any(), any());

        assertThat(undo(link).get("state").asString()).isEqualTo("UNDONE");
        assertThat(remindersOf(email)).containsEntry("reminders_enabled", true).containsEntry("report_reminder", "WEEKLY")
                .containsEntry("report_reminder_day", 3);

        String next = link(sentAt(email, at(9).plus(1, ChronoUnit.DAYS)), "Turn off these reminders");
        mockMvc.perform(post(LINKS + next + "/unsubscribe").contentType("application/x-www-form-urlencoded").content("List-Unsubscribe=One-Click"))
                .andExpect(status().isNoContent());
        assertThat(remindersOf(email)).containsEntry("reminders_enabled", false);
    }

    /** NFR-87-01, NFR-87-02: private answers, and a limit on tries. */
    @Test
    void answersArePrivateAndTriesAreLimited() throws Exception {
        mockMvc.perform(from(get(LINKS + "guess"), "10.87.0.1")).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().string("X-Robots-Tag", "noindex, nofollow"));
        for (int guess = 0; guess < 29; guess++) {
            mockMvc.perform(from(post(LINKS + "guess" + guess), "10.87.0.1")).andExpect(status().isOk());
        }
        mockMvc.perform(from(post(LINKS + "guess-more"), "10.87.0.1")).andExpect(status().isTooManyRequests());
    }

    private static MockHttpServletRequestBuilder from(MockHttpServletRequestBuilder request, String address) {
        return request.header("X-Forwarded-For", address);
    }

    private ReminderMail mail() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        return sentAt(email, at(9));
    }

    private static String link(ReminderMail mail, String label) {
        Matcher found = Pattern.compile(Pattern.quote(label) + ": https://vms\\.example/reminder#([\\w-]{43})").matcher(mail.text());
        assertThat(found.find()).as(mail.text()).isTrue();
        return found.group(1);
    }

    private JsonNode open(String link) throws Exception {
        return read(get(LINKS + link));
    }

    private JsonNode press(String link) throws Exception {
        return read(post(LINKS + link));
    }

    private JsonNode undo(String link) throws Exception {
        return read(post(LINKS + link + "/undo"));
    }

    private JsonNode read(MockHttpServletRequestBuilder request) throws Exception {
        String address = "10.88." + (System.nanoTime() >> 8 & 255) + "." + (System.nanoTime() & 255);
        return objectMapper.readTree(mockMvc.perform(from(request, address)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private String taskStatus(long task) {
        return jdbc.queryForObject("select status from task_items where id = ?", String.class, task);
    }

    private String due(long task) {
        return jdbc.queryForObject("select due_date from task_items where id = ?", java.sql.Date.class, task).toString();
    }

    private int focusCount() {
        return jdbc.queryForObject("select count(*) from daily_focus where user_id = ?", Integer.class, userId(email));
    }

    private Map<String, Object> remindersOf(String address) {
        return jdbc.queryForMap("select reminders_enabled, reminder_evening, reminder_plan_week, report_reminder, report_reminder_day "
                + "from app_users where email = ?", address);
    }
}
