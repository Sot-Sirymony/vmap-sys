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
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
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
import tools.jackson.databind.ObjectMapper;

/**
 * V66 (GS-FR-34): morning, evening and weekly review reminders, each off by
 * default and each on its own; the evening one goes once a day and only while
 * the day's reflection is still open.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GrowthReminderFlowTests {

    @Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbc;
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ReminderRunner reminderRunner;

    @MockitoBean
    private ReminderMailer reminderMailer;

    @Test
    void theGrowthRemindersStartOffAndAreSavedOneByOne() throws Exception {
        String token = register("v66-remind-settings");
        send(get("/api/account/reminders"), token, null)
                .andExpect(jsonPath("$.morning").value(false))
                .andExpect(jsonPath("$.evening").value(false))
                .andExpect(jsonPath("$.weeklyReview").value(false))
                .andExpect(jsonPath("$.eveningHour").value(19));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morning", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.morning").value(true))
                .andExpect(jsonPath("$.evening").value(false));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "evening", true, "weeklyReview", true))
                .andExpect(jsonPath("$.morning").value(true))
                .andExpect(jsonPath("$.evening").value(true))
                .andExpect(jsonPath("$.weeklyReview").value(true));
    }

    @Test
    void theMorningAndSundayLinesGoOnlyWhenSwitchedOn() throws Exception {
        when(reminderMailer.isConfigured()).thenReturn(true);
        String email = "v66-remind-morning-" + System.nanoTime() + "@example.com";
        String token = registerEmail(email);
        LocalDate sunday = LocalDate.now(ZoneOffset.UTC).with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morning", true, "weeklyReview", true))
                .andExpect(status().isOk());
        clearInvocations(reminderMailer);

        // Here the day before, or the reminders would rest (V87, FR-87-25).
        jdbc.update("update app_users set last_today_visit_at = ? where email = ?",
                java.sql.Timestamp.from(sunday.minusDays(1).atTime(9, 0).toInstant(ZoneOffset.UTC)), email);
        reminderRunner.remindIfDue(userId(email), sunday.atTime(9, 0).toInstant(ZoneOffset.UTC));

        ArgumentCaptor<ReminderMail> body = ArgumentCaptor.forClass(ReminderMail.class);
        verify(reminderMailer).send(eq(email), body.capture(), any());
        assertThat(body.getValue().text()).contains("Daily Log: read Proverbs " + sunday.getDayOfMonth())
                .contains("Your weekly review is open");

        // Once a day, and nothing on a Monday with the morning one off.
        clearInvocations(reminderMailer);
        reminderRunner.remindIfDue(userId(email), sunday.atTime(10, 0).toInstant(ZoneOffset.UTC));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morning", false)).andExpect(status().isOk());
        reminderRunner.remindIfDue(userId(email), sunday.plusDays(1).atTime(9, 0).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, never()).send(anyString(), any(), any());
    }

    @Test
    void theEveningReminderGoesOnceAndNotAfterTheReflection() throws Exception {
        String email = "v66-remind-evening-" + System.nanoTime() + "@example.com";
        String token = registerEmail(email);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "evening", true)).andExpect(status().isOk());
        clearInvocations(reminderMailer);

        reminderRunner.remindIfDue(userId(email), today.atTime(18, 0).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, never()).send(anyString(), any(), any());

        reminderRunner.remindIfDue(userId(email), today.atTime(19, 30).toInstant(ZoneOffset.UTC));
        reminderRunner.remindIfDue(userId(email), today.atTime(20, 0).toInstant(ZoneOffset.UTC));
        ArgumentCaptor<ReminderMail> body = ArgumentCaptor.forClass(ReminderMail.class);
        verify(reminderMailer, times(1)).send(eq(email), body.capture(), any());
        assertThat(body.getValue().text()).contains("Evening reflection");

        // The next day the reflection is written first, so nothing goes.
        clearInvocations(reminderMailer);
        jdbcTemplate.update("insert into daily_entries (user_id, entry_date, chapter, read_done, step_done, routine_seconds, applied, "
                + "created_at, updated_at) values (?, ?, ?, false, false, 0, 'YES', current_timestamp, current_timestamp)",
                userId(email), today.plusDays(1), today.plusDays(1).getDayOfMonth());
        reminderRunner.remindIfDue(userId(email), today.plusDays(1).atTime(19, 30).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, never()).send(anyString(), any(), any());
    }

    private String register(String prefix) throws Exception {
        return registerEmail(prefix + "-" + System.nanoTime() + "@example.com");
    }

    private String registerEmail(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V66 Reminder User", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private long userId(String email) {
        return jdbcTemplate.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }
}
