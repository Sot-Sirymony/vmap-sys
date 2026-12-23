package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.reminder.ReminderRunner;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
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
import tools.jackson.databind.ObjectMapper;

/** V87 Phase 2 (FR-87-01 to FR-87-09): the right language, one message, a link in it, tried again but never twice. */
@SpringBootTest(properties = "app.reminders.site-url=https://vms.example")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReminderV87FlowTests {

    private static final LocalDate TODAY = LocalDate.now(ZoneOffset.UTC);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private ReminderRunner runner;
    @MockitoBean
    private ReminderMailer mailer;

    private String email;
    private String token;

    @BeforeEach
    void person() throws Exception {
        email = "v87-" + System.nanoTime() + "@example.com";
        token = register(email);
        clearInvocations(mailer);
    }

    /** AC-87-01: the chosen language, for each person their own. */
    @Test
    void remindersAreWrittenInTheSavedLanguage() throws Exception {
        String other = "v87-en-" + System.nanoTime() + "@example.com";
        String otherToken = register(other);
        send(put("/api/account/language"), token, Map.of("language", "km")).andExpect(status().isNoContent());
        send(put("/api/account/language"), token, Map.of("language", "fr")).andExpect(status().isBadRequest());
        // A choice from before V87 on another browser does not replace the newer one.
        send(put("/api/account/language"), token, Map.of("language", "en", "onlyIfNone", true)).andExpect(status().isNoContent());
        send(put("/api/account/language"), otherToken, Map.of("language", "en", "onlyIfNone", true)).andExpect(status().isNoContent());
        remindersOn(token, Map.of("enabled", true));
        remindersOn(otherToken, Map.of("enabled", true));

        assertThat(sentAt(email, at(9)).text()).contains("សួស្តី", "បើកថ្ងៃនេះ: https://vms.example/today").doesNotContain("Hello");
        assertThat(sentAt(other, at(9)).text()).contains("Hello V87 User,", "Open today: https://vms.example/today");
    }

    /** AC-87-04: five items, late ones first and in words, then the rest as a number. */
    @Test
    void atMostFiveItemsLateOnesFirst() throws Exception {
        long step = step(TODAY.plusDays(30));
        for (int number = 1; number <= 5; number++) {
            task(step, "Due " + number, TODAY, number == 4 ? "CRITICAL" : "LOW");
        }
        task(step, "Late a day", TODAY.minusDays(1), "CRITICAL");
        task(step, "Late two days", TODAY.minusDays(2), "LOW");
        remindersOn(token, Map.of("enabled", true));

        ReminderMail mail = sentAt(email, at(9));

        assertThat(mail.subject()).isEqualTo("5 due today, 2 late");
        assertThat(mail.text()).contains("5 tasks are due today. The first is Due 4.", "Late two days (2 days late)",
                "Late a day (1 day late)", "Due 4 (due today)", "and 2 more").doesNotContain("OVERDUE");
        assertThat(mail.text().indexOf("Late two days")).isLessThan(mail.text().indexOf("Late a day"));
        assertThat(mail.text().indexOf("Late a day")).isLessThan(mail.text().indexOf("Due 4 (due today)"));
    }

    @Test
    void theFocusComesFirstAndIsNotRepeated() throws Exception {
        long step = step(TODAY.plusDays(30));
        long chosen = task(step, "Chosen", TODAY, "LOW");
        task(step, "Other", TODAY, "HIGH");
        send(put("/api/daily-plan/" + TODAY + "/focus"), token, Map.of("items", List.of(Map.of("kind", "TASK", "id", chosen))))
                .andExpect(status().is2xxSuccessful());
        remindersOn(token, Map.of("enabled", true));

        String text = sentAt(email, at(9)).text();

        assertThat(text).contains("Your focus today\n- Chosen");
        assertThat(text.indexOf("- Chosen")).isLessThan(text.indexOf("- Other")).isEqualTo(text.lastIndexOf("- Chosen"));
    }

    /** AC-87-03: the Monday parts are in the one morning message. */
    @Test
    void aMondayHasOneMorningMessage() throws Exception {
        LocalDate monday = TODAY.with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY));
        remindersOn(token, Map.of("enabled", true, "morning", true, "planWeek", true, "streamlineNudges", true));

        String text = sentAt(email, monday.atTime(9, 0).toInstant(ZoneOffset.UTC)).text();

        assertThat(text).contains("Plan your week", "https://vms.example/tasks?view=week", "https://vms.example/daily-log");
    }

    /** AC-87-12: a failed send goes again on a later run, once; three tries at most and not after three hours. */
    @Test
    void aFailedReminderIsTriedAgainAndNeverSentTwice() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        answer(ReminderSendState.FAILED);
        run(at(8));
        answer(ReminderSendState.SENT);
        run(at(8).plusSeconds(900));
        run(at(8).plusSeconds(1800));
        verify(mailer, times(2)).send(eq(email), any(), any());
        assertThat(jdbc.queryForMap("select state, tries from reminder_sends where user_id = ?", userId(email)))
                .containsEntry("state", "SENT").containsEntry("tries", 2);
    }

    @Test
    void aReminderIsGivenUpAfterThreeTriesOrThreeHours() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        answer(ReminderSendState.FAILED);
        for (int run = 0; run < 5; run++) {
            run(at(8).plusSeconds(900L * run));
        }
        verify(mailer, times(3)).send(eq(email), any(), any());

        String late = "v87-late-" + System.nanoTime() + "@example.com";
        remindersOn(register(late), Map.of("enabled", true));
        runner.remindIfDue(userId(late), at(8));
        runner.remindIfDue(userId(late), at(11));
        verify(mailer, times(1)).send(eq(late), any(), any());
    }

    /** NFR-87-07: two servers at the same moment, one message. */
    @Test
    void twoServersSendOneMessage() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        ExecutorService servers = Executors.newFixedThreadPool(2);
        try {
            Callable<Void> server = () -> {
                run(at(9));
                return null;
            };
            for (Future<Void> done : servers.invokeAll(List.of(server, server))) {
                done.get();
            }
        } finally {
            servers.shutdownNow();
        }
        verify(mailer, times(1)).send(eq(email), any(), any());
    }

    /** FR-87-08: with the wisdom tools hidden it asks about the day, and not once the day is closed. */
    @Test
    void theEveningAsksAboutTheDayWhenWisdomIsHidden() throws Exception {
        remindersOn(token, Map.of("enabled", false, "evening", true));
        assertThat(sentAt(email, at(19)).text()).contains("did you apply today's verse", "https://vms.example/daily-log?part=evening");

        jdbc.update("update app_users set hide_wisdom = true where id = ?", userId(email));
        Instant tomorrow = TODAY.plusDays(1).atTime(19, 0).toInstant(ZoneOffset.UTC);
        assertThat(sentAt(email, tomorrow).text()).contains("Close your day in one minute.", "https://vms.example/today?close=1")
                .doesNotContain("verse");

        LocalDate closed = TODAY.plusDays(2);
        send(post("/api/reviews"), token, Map.of("reviewType", "DAILY", "reviewDate", closed.atTime(18, 0).toString(), "summary", "Fine"))
                .andExpect(status().isCreated());
        clearInvocations(mailer);
        run(closed.atTime(19, 0).toInstant(ZoneOffset.UTC));
        verify(mailer, never()).send(anyString(), any(), any());
    }

    /** AC-87-14: one sent this morning by the version before V87 is not sent again after the update. */
    @Test
    void theDayOfTheUpdateSendsNothingTwice() throws Exception {
        remindersOn(token, Map.of("enabled", true));
        jdbc.update("update app_users set last_reminder_on = ? where id = ?", TODAY, userId(email));
        run(at(9));
        verify(mailer, never()).send(anyString(), any(), any());
    }

    private void answer(ReminderSendState state) {
        doAnswer(call -> {
            Consumer<ReminderSendState> done = call.getArgument(2);
            done.accept(state);
            return null;
        }).when(mailer).send(anyString(), any(), any());
    }

    private ReminderMail sentAt(String address, Instant now) {
        clearInvocations(mailer);
        runner.remindIfDue(userId(address), now);
        ArgumentCaptor<ReminderMail> mail = ArgumentCaptor.forClass(ReminderMail.class);
        verify(mailer).send(eq(address), mail.capture(), any());
        return mail.getValue();
    }

    private void run(Instant now) {
        runner.remindIfDue(userId(email), now);
    }

    private static Instant at(int hour) {
        return TODAY.atTime(hour, 0).toInstant(ZoneOffset.UTC);
    }

    private void remindersOn(String who, Map<String, Object> settings) throws Exception {
        Map<String, Object> body = new java.util.HashMap<>(settings);
        body.put("timeZone", "UTC");
        send(put("/api/account/reminders"), who, body).andExpect(status().isOk());
    }

    private long step(LocalDate date) throws Exception {
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "It is done", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "MEDIUM", "status", "ACTIVE",
                "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "A goal", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        return id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "A step", "owner", "Me", "sequenceNumber", 1,
                "complex", false, "priority", "MEDIUM", "targetDate", date.toString(), "status", "NOT_STARTED")));
    }

    private long task(long step, String title, LocalDate due, String priority) throws Exception {
        return id(send(post("/api/tasks"), token, Map.of("stepId", step, "title", title, "owner", "Me", "priority", priority,
                "dueDate", due.toString(), "status", "NOT_STARTED", "progressPercent", 0)));
    }

    private long id(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    private String register(String address) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V87 User", "email", address, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private long userId(String address) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, address);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String who, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + who).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }
}
