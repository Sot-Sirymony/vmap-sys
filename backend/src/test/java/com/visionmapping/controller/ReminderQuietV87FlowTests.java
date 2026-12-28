package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.mockingDetails;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.mail.ReminderMail;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.junit.jupiter.api.Test;

/** V87 Phase 4 (FR-87-25 to FR-87-29): reminders rest during a quiet spell and start again after a visit. */
class ReminderQuietV87FlowTests extends ReminderFlowSupport {

    /** AC-87-09 and AC-87-10: messages on days 3, 7 and 14 only, without counts of late work, and then silence. */
    @Test
    void threeReturnMessagesAndThenSilence() throws Exception {
        long step = step(TODAY.minusDays(1));
        task(step, "A long one", TODAY.minusDays(1), "HIGH");
        long shortest = task(step, "Call the bank", TODAY.minusDays(1), "HIGH");
        jdbc.update("update task_items set estimated_hours = 0.5 where id = ?", shortest);
        // Without a current dream, the shortest open task is the small step.
        jdbc.update("update dreams set is_current = false where user_id = ?", userId(email));
        remindersOn(token, Map.of("enabled", true, "evening", true));

        Map<Integer, List<String>> subjects = new TreeMap<>();
        Map<Integer, String> texts = new TreeMap<>();
        for (int day = 1; day <= 20; day++) {
            clearInvocations(mailer);
            run(on(day, 9));
            run(on(day, 19));
            List<ReminderMail> sent = mockingDetails(mailer).getInvocations().stream().map(call -> (ReminderMail) call.getArgument(1)).toList();
            if (!sent.isEmpty()) {
                subjects.put(day, sent.stream().map(ReminderMail::subject).toList());
                texts.put(day, sent.get(0).text());
            }
        }

        assertThat(subjects.keySet()).containsExactly(1, 2, 3, 7, 14);
        assertThat(subjects.get(3)).containsExactly("One small step today");
        for (int day : List.of(3, 7, 14)) {
            assertThat(texts.get(day)).contains("Call the bank", "Catch up: https://vms.example/today?catchup=1", "Fewer or no reminders: ")
                    .doesNotContainIgnoringCase("late").doesNotContain("Done: ", "overdue", "missed");
        }
        assertThat(texts.get(7)).doesNotContain("We will stop writing");
        assertThat(texts.get(14)).contains("We will stop writing for now. Your plan is safe and will be here when you come back.");
    }

    /** FR-87-26: the next step of the current dream comes before the shortest task. */
    @Test
    void theNextDreamStepComesFirst() throws Exception {
        task(step(TODAY.minusDays(1)), "Call the bank", TODAY.minusDays(1), "HIGH");
        remindersOn(token, Map.of("enabled", true));
        assertThat(sentAt(email, on(3, 9)).text()).contains("A good one to start with: A step.").doesNotContain("Call the bank");
    }

    /** V112 (FR-112-30): neither the next step nor the shortest task of a paused dream is named. */
    @Test
    void aPausedDreamIsNotNamed() throws Exception {
        task(step(TODAY.minusDays(1)), "Call the bank", TODAY.minusDays(1), "HIGH");
        remindersOn(token, Map.of("enabled", true));
        jdbc.update("update dreams set status = 'PAUSED' where user_id = ?", userId(email));
        assertThat(sentAt(email, on(3, 9)).text()).doesNotContain("A step", "Call the bank", "A good one to start with");
    }

    /** AC-87-11: opening Today ends the spell, and the reminders are back the day after. */
    @Test
    void reminderStartAgainTheDayAfterAVisit() throws Exception {
        task(step(TODAY.minusDays(1)), "Call the bank", TODAY.minusDays(1), "HIGH");
        remindersOn(token, Map.of("enabled", true));
        away(20);
        clearInvocations(mailer);
        run(at(9));
        verify(mailer, never()).send(anyString(), any(), any());
        assertThat(quiet()).isTrue();

        openToday();
        assertThat(quiet()).isFalse();
        run(at(12));
        verify(mailer, never()).send(anyString(), any(), any());

        assertThat(sentAt(email, on(1, 9)).text()).contains("Call the bank").doesNotContain("Catch up");
    }

    /** FR-87-25: a reminder for one weekday was asked for that day, so it neither rests nor brings return messages. */
    @Test
    void aWeeklyReminderDoesNotRest() throws Exception {
        remindersOn(token, Map.of("enabled", false, "planWeek", true));
        away(20);
        java.time.LocalDate monday = TODAY.with(java.time.temporal.TemporalAdjusters.next(java.time.DayOfWeek.MONDAY));
        clearInvocations(mailer);
        for (int day = 1; day <= 6; day++) {
            run(monday.plusDays(day).atTime(9, 0).toInstant(java.time.ZoneOffset.UTC));
        }
        verify(mailer, never()).send(anyString(), any(), any());
        assertThat(sentAt(email, monday.plusDays(7).atTime(9, 0).toInstant(java.time.ZoneOffset.UTC)).subject()).isEqualTo("Plan your week");
    }

    /** FR-87-28: a change without opening Today, for example through the assistant, is being back too. */
    @Test
    void aChangeAlsoEndsTheSpell() throws Exception {
        long task = task(step(TODAY.minusDays(1)), "Call the bank", TODAY.minusDays(1), "HIGH");
        remindersOn(token, Map.of("enabled", true));
        away(20);
        run(at(9));
        jdbc.update("update task_items set updated_at = ? where id = ?", Timestamp.from(at(10)), task);
        assertThat(sentAt(email, on(1, 9)).text()).contains("Call the bank");
        assertThat(quiet()).isFalse();
    }

    /** FR-87-25: a task the repeat rule made, and its step at that moment, are not the person's own change. */
    @Test
    void aRepeatedTaskIsNotAVisit() throws Exception {
        long step = step(TODAY.minusDays(1));
        long made = task(step, "Water the plants", TODAY, "LOW");
        remindersOn(token, Map.of("enabled", true));
        away(20);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("insert into task_repeat_rules (user_id, step_id, title, cadence, next_due, active, created_at, updated_at) "
                + "values (?, ?, 'Water the plants', 'WEEKLY', ?, true, ?, ?)", userId(email), step, TODAY.plusDays(7), now, now);
        jdbc.update("update task_items set repeat_rule_id = (select max(id) from task_repeat_rules where step_id = ?), created_at = ?, updated_at = ? "
                + "where id = ?", step, now, now, made);
        jdbc.update("update vision_steps set updated_at = ? where id = ?", now, step);
        clearInvocations(mailer);
        run(at(9));
        verify(mailer, never()).send(anyString(), any(), any());
    }

    /** AC-87-12: the report the person asked for still comes, alone or inside a return message. */
    @Test
    void theReportReminderStillGoesOut() throws Exception {
        task(step(TODAY.minusDays(1)), "Call the bank", TODAY.minusDays(1), "HIGH");
        remindersOn(token, Map.of("enabled", true, "reportReminder", "WEEKLY", "reportReminderDay", TODAY.getDayOfWeek().getValue()));
        away(20);
        ReminderMail report = sentAt(email, at(9));
        assertThat(report.text()).contains("/reports").doesNotContain("Call the bank");

        String other = "v87-both-" + System.nanoTime() + "@example.com";
        remindersOn(register(other), Map.of("enabled", true, "reportReminder", "WEEKLY", "reportReminderDay", TODAY.getDayOfWeek().getValue()));
        assertThat(sentAt(other, on(7, 9)).text()).contains("/reports", "/today?catchup=1", "Open Today and choose one small thing.");
    }

    private void away(int days) {
        Timestamp then = Timestamp.from(Instant.now().minus(days, ChronoUnit.DAYS));
        long user = userId(email);
        jdbc.update("update app_users set created_at = ?, last_today_visit_at = ? where id = ?", then, then, user);
        jdbc.update("update task_items set created_at = ?, updated_at = ? where user_id = ?", then, then, user);
        jdbc.update("update vision_steps set created_at = ?, updated_at = ? where user_id = ?", then, then, user);
    }

    private void openToday() throws Exception {
        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).param("tz", "UTC")
                .header("Authorization", "Bearer " + token)).andExpect(status().isOk());
    }

    private boolean quiet() {
        return jdbc.queryForObject("select reminder_quiet from app_users where email = ?", Boolean.class, email);
    }

    private static Instant on(int day, int hour) {
        return at(hour).plus(day, ChronoUnit.DAYS);
    }
}
