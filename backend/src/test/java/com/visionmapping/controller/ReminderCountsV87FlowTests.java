package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.service.GrowthMetricsService;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import tools.jackson.databind.JsonNode;

/** V87 Phase 6 (FR-87-31 to FR-87-33): the example, and counts that say nothing about one person. */
class ReminderCountsV87FlowTests extends ReminderFlowSupport {

    @Autowired
    private GrowthMetricsService metrics;

    /** FR-87-31: tomorrow's message in my language; nothing is sent and no link is made. */
    @Test
    void theExampleShowsTomorrowAndSendsNothing() throws Exception {
        assertThat(example().get("nothing").asBoolean()).isTrue();

        long step = step(TODAY.plusDays(30));
        task(step, "Due tomorrow", TODAY.plusDays(1), "HIGH");
        task(step, "Due today", TODAY, "HIGH");
        remindersOn(token, Map.of("enabled", true));
        JsonNode example = example();
        assertThat(example.get("nothing").asBoolean()).isFalse();
        assertThat(example.toString()).contains("Due tomorrow (due today)", "Due today (1 day late)", "Move to tomorrow", "Open today")
                .doesNotContain("http");
        jdbc.update("update app_users set language = 'km' where email = ?", email);
        assertThat(example().get("lead").asString()).contains("Due tomorrow").doesNotContain("is due");

        assertThat(jdbc.queryForObject("select count(*) from reminder_links where user_id = ?", Integer.class, userId(email))).isZero();
        verify(mailer, never()).send(anyString(), any(), any());
        mockMvc.perform(get("/api/reminders/example")).andExpect(status().isUnauthorized());
    }

    /** FR-87-32: a used link, a visit within a day and turning off are each noted on the message. */
    @Test
    void usingAMessageIsCountedWithoutItsWords() throws Exception {
        task(step(TODAY.plusDays(30)), "Private title", TODAY, "HIGH");
        remindersOn(token, Map.of("enabled", true));
        answer(ReminderSendState.SENT);
        String text = sentAt(email, at(9)).text();
        press(link(text, "Done"));
        assertThat(sendColumn("actions_used")).isEqualTo("1");

        jdbc.update("update app_users set last_today_visit_at = null where email = ?", email);
        openToday();
        assertThat(sendColumn("returned_at")).isNotNull();

        press(link(text, "Turn off these reminders"));
        assertThat(turnedOff()).isEqualTo(1);
        mockMvc.perform(post("/api/v1/public/reminder-links/" + link(text, "Turn off these reminders") + "/undo")).andExpect(status().isOk());
        assertThat(turnedOff()).isZero();
        remindersOn(token, Map.of("enabled", false));
        remindersOn(token, Map.of("enabled", false));
        assertThat(turnedOff()).isEqualTo(1);
        assertThat(jdbc.queryForList("select * from reminder_sends where user_id = ?", userId(email)).toString()).doesNotContain("Private");
    }

    /** AC-87-15: below ten people every figure is withheld, zero included. */
    @Test
    void tenPeopleAreNeededForAFigure() {
        // A month no other test writes in.
        YearMonth month = YearMonth.from(TODAY).minusYears(2);
        LocalDate monday = month.atDay(1).with(TemporalAdjusters.firstInMonth(DayOfWeek.MONDAY));
        for (int person = 0; person < 10; person++) {
            long user = person(person);
            jdbc.update("insert into reminder_sends (user_id, reminder_day, kind, channel, state, tries, actions_used, returned_at, created_at, updated_at) "
                            + "values (?, ?, 'MORNING', 'EMAIL', 'SENT', 1, ?, ?, ?, ?)", user, monday.plusDays(2), person < 9 ? 2 : 0,
                    now(), now(), now());
        }
        assertThat(metrics.report(month.toString()).reminders()).singleElement().satisfies(week -> {
            assertThat(week.week()).isEqualTo(monday);
            assertThat(week.channel()).isEqualTo("EMAIL");
            assertThat(week.sent()).isEqualTo(10);
            assertThat(week.used()).isNull();
            assertThat(week.cameBack()).isEqualTo(10);
            assertThat(week.turnedOff()).isNull();
        });
    }

    /** NFR-87-07: two servers at the same moment still send one message. */
    @Test
    void twoServersSendOneMessage() throws Exception {
        task(step(TODAY.plusDays(30)), "Once", TODAY, "HIGH");
        remindersOn(token, Map.of("enabled", true));
        long user = userId(email);
        ExecutorService servers = Executors.newFixedThreadPool(4);
        CountDownLatch start = new CountDownLatch(1);
        for (int server = 0; server < 4; server++) {
            servers.execute(() -> {
                try {
                    start.await();
                    runner.remindIfDue(user, at(9));
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                }
            });
        }
        start.countDown();
        servers.shutdown();
        assertThat(servers.awaitTermination(30, TimeUnit.SECONDS)).isTrue();
        verify(mailer, times(1)).send(eq(email), any(), any());
    }

    private long person(int number) {
        String address = "v87-count-" + number + "-" + System.nanoTime() + "@example.com";
        try {
            register(address);
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
        return userId(address);
    }

    private static java.sql.Timestamp now() {
        return java.sql.Timestamp.from(Instant.now());
    }

    private JsonNode example() throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/reminders/example").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private void openToday() throws Exception {
        mockMvc.perform(get("/api/daily-plan").param("date", TODAY.toString()).header("Authorization", "Bearer " + token)).andExpect(status().isOk());
    }

    private void press(String link) throws Exception {
        mockMvc.perform(post("/api/v1/public/reminder-links/" + link)).andExpect(status().isOk());
    }

    private static String link(String text, String label) {
        Matcher found = Pattern.compile(Pattern.quote(label) + ": https://vms\\.example/reminder#([\\w-]{43})").matcher(text);
        assertThat(found.find()).as(text).isTrue();
        return found.group(1);
    }

    private String sendColumn(String column) {
        List<String> values = jdbc.queryForList("select " + column + " from reminder_sends where kind = 'MORNING' and user_id = ?", String.class, userId(email));
        return values.isEmpty() ? null : values.get(0);
    }

    private int turnedOff() {
        return jdbc.queryForObject("select count(*) from reminder_sends where kind = 'TURNED_OFF' and user_id = ?", Integer.class, userId(email));
    }
}
