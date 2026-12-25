package com.visionmapping.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.enums.ReminderSendState;
import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.reminder.ReminderRunner;
import com.visionmapping.support.PlanFixture;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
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

/** What the V87 reminder tests share: a person, their plan and the mailer that only remembers. */
@SpringBootTest(properties = {"app.reminders.site-url=https://vms.example", "app.reminders.api-url=https://api.example"})
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class ReminderFlowSupport {

    protected static final LocalDate TODAY = LocalDate.now(ZoneOffset.UTC);

    @Autowired
    protected MockMvc mockMvc;
    @Autowired
    protected ObjectMapper objectMapper;
    @Autowired
    protected JdbcTemplate jdbc;
    @Autowired
    protected ReminderRunner runner;
    @MockitoBean
    protected ReminderMailer mailer;

    protected String email;
    protected String token;

    @BeforeEach
    void person() throws Exception {
        email = "v87-" + System.nanoTime() + "@example.com";
        token = register(email);
        clearInvocations(mailer);
    }

    protected void answer(ReminderSendState state) {
        doAnswer(call -> {
            Consumer<ReminderSendState> done = call.getArgument(2);
            done.accept(state);
            return null;
        }).when(mailer).send(anyString(), any(), any());
    }

    protected ReminderMail sentAt(String address, Instant now) {
        clearInvocations(mailer);
        runner.remindIfDue(userId(address), now);
        ArgumentCaptor<ReminderMail> mail = ArgumentCaptor.forClass(ReminderMail.class);
        verify(mailer).send(eq(address), mail.capture(), any());
        return mail.getValue();
    }

    protected void run(Instant now) {
        runner.remindIfDue(userId(email), now);
    }

    protected static Instant at(int hour) {
        return TODAY.atTime(hour, 0).toInstant(ZoneOffset.UTC);
    }

    protected void remindersOn(String who, Map<String, Object> settings) throws Exception {
        Map<String, Object> body = new java.util.HashMap<>(settings);
        body.put("timeZone", "UTC");
        send(put("/api/account/reminders"), who, body).andExpect(status().isOk());
    }

    protected long step(LocalDate date) throws Exception {
        long area = id(send(post("/api/vision-areas"), token, Map.of("name", "Home", "priority", "HIGH", "status", "ACTIVE")));
        long dream = id(send(post("/api/dreams"), token, Map.of("visionAreaId", area, "title", "Own a home", "whyImportant", "It matters",
                "successDefinition", "It is done", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "MEDIUM", "status", "ACTIVE",
                "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        long goal = id(send(post("/api/goals"), token, Map.of("dreamId", dream, "title", "A goal", "priority", "MEDIUM",
                "status", "NOT_STARTED", "moonshot", false, "scheduleMode", "BOTTOM_UP")));
        return id(send(post("/api/steps"), token, Map.of("goalId", goal, "title", "A step", "owner", "Me", "sequenceNumber", 1,
                "complex", false, "priority", "MEDIUM", "targetDate", date.toString(), "status", "NOT_STARTED")));
    }

    protected long task(long step, String title, LocalDate due, String priority) throws Exception {
        return id(send(post("/api/tasks"), token, Map.of("stepId", step, "title", title, "owner", "Me", "priority", priority,
                "dueDate", due.toString(), "status", "NOT_STARTED", "progressPercent", 0)));
    }

    protected long id(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asLong();
    }

    /** V99 (D-99-5): a weekly review is only due for a person whose first dream is seven days old. */
    protected String registerWithADream(String address) throws Exception {
        String who = register(address);
        reviewDue(who);
        return who;
    }

    protected void reviewDue(String who) throws Exception {
        PlanFixture.oldDream(mockMvc, objectMapper, jdbc, who);
    }

    protected String register(String address) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V87 User", "email", address, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    protected long userId(String address) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, address);
    }

    protected ResultActions send(MockHttpServletRequestBuilder request, String who, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + who).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }
}
