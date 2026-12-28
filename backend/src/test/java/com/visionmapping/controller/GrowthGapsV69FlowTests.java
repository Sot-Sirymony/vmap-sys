package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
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
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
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
 * V69 end-to-end (docs/VMS_BRD_V69.0.0.md in git history at commit 7176da6, 69.0.1): weekly chain actions and their one-time copy, the score
 * history, the support box help lines, the Next dream step on Today, the Daily Log and the morning reminder, the
 * request's next step, "I made this change", the backup-path switch time and the summaries. Every user is on UTC.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GrowthGapsV69FlowTests {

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
    void anOldWeekActionIsCopiedOnceAndEachWeekIsTickedOnItsOwn() throws Exception {
        String email = email("chains");
        String token = user(email);
        String stranger = user(email("chains-other"));
        long userId = userId(email);
        LocalDate week = monday(today());
        // Before V69 the action lived on the plan only (AC-69-09).
        oldPlan(userId, "fearScore", "  Share one draft  ");
        oldPlan(userId, "visionScore", "Read my vision aloud");
        // Last week's row, for Use again and the history.
        jdbc.update("insert into chain_week_actions (user_id, chain_key, week_start, action_text, done_at, created_at, updated_at)"
                + " values (?, 'settlingScore', ?, 'Ask for a raise', ?, ?, ?)", userId, Date.valueOf(week.minusWeeks(1)),
                now(), now(), now());

        JsonNode plans = read(send(get("/api/growth/chain-plans"), token, null).andExpect(status().isOk()));
        JsonNode fear = plan(plans, "fearScore");
        assertThat(fear.get("weekAction").asString()).isEqualTo("Share one draft");
        assertThat(fear.get("weekStart").asString()).isEqualTo(week.toString());
        assertThat(fear.get("weekActionDone").asBoolean()).isFalse();
        assertThat(plan(plans, "visionScore").get("weekActionId").isNull()).isFalse();
        JsonNode settling = plan(plans, "settlingScore");
        // settlingScore already had a weekly row, so nothing was copied for it.
        assertThat(settling.get("weekActionId").isNull()).isTrue();
        assertThat(settling.get("lastWeekAction").asString()).isEqualTo("Ask for a raise");
        assertThat(settling.get("earlierWeeks").size()).isOne();
        assertThat(settling.get("earlierWeeks").get(0).get("done").asBoolean()).isTrue();
        // A second open copies nothing.
        send(get("/api/growth/chain-plans"), token, null).andExpect(status().isOk());
        assertThat(rows(userId)).isEqualTo(3);

        long fearAction = fear.get("weekActionId").asLong();
        JsonNode ticked = read(send(put("/api/growth/chain-week-actions/" + fearAction + "/done"), token, Map.of("done", true))
                .andExpect(status().isOk()));
        assertThat(plan(ticked, "fearScore").get("weekActionDone").asBoolean()).isTrue();
        // BR-69-7: another user's action is not found, with one plain message.
        send(put("/api/growth/chain-week-actions/" + fearAction + "/done"), stranger, Map.of("done", true))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("We could not find this item."));
        send(put("/api/growth/chain-week-actions/" + fearAction + "/done"), token, Map.of())
                .andExpect(status().isBadRequest());

        // Changing the text starts the week's tick again; the same text keeps it.
        JsonNode same = read(send(put("/api/growth/chain-plans/fearScore"), token, planBody("Share one draft")).andExpect(status().isOk()));
        assertThat(plan(same, "fearScore").get("weekActionDone").asBoolean()).isTrue();
        JsonNode changed = read(send(put("/api/growth/chain-plans/fearScore"), token, planBody("Share two drafts"))
                .andExpect(status().isOk()));
        assertThat(plan(changed, "fearScore").get("weekAction").asString()).isEqualTo("Share two drafts");
        assertThat(plan(changed, "fearScore").get("weekActionDone").asBoolean()).isFalse();
        assertThat(jdbc.queryForObject("select week_action from chain_plans where user_id = ? and chain_key = 'fearScore'",
                String.class, userId)).isEqualTo("Share two drafts");

        // A new row is made for a chain with none this week; a blank one cannot be ticked.
        JsonNode criticism = read(send(put("/api/growth/chain-plans/criticismScore"), token, planBody("Ask one person for feedback"))
                .andExpect(status().isOk()));
        assertThat(plan(criticism, "criticismScore").get("weekActionId").isNull()).isFalse();
        JsonNode cleared = read(send(put("/api/growth/chain-plans/criticismScore"), token, planBody(" ")).andExpect(status().isOk()));
        long blank = plan(cleared, "criticismScore").get("weekActionId").asLong();
        assertThat(plan(cleared, "criticismScore").get("weekAction").isNull()).isTrue();
        send(put("/api/growth/chain-week-actions/" + blank + "/done"), token, Map.of("done", true))
                .andExpect(status().isBadRequest());
        send(put("/api/growth/chain-week-actions/" + blank + "/done"), token, Map.of("done", false))
                .andExpect(status().isOk());
        // A chain left blank with no row gets none.
        send(put("/api/growth/chain-plans/prioritiesScore"), token, planBody(null)).andExpect(status().isOk());

        // The weekly summary counts this week's written actions and the ticked ones (DC-FR-07).
        send(put("/api/growth/chain-week-actions/" + plan(changed, "visionScore").get("weekActionId").asLong() + "/done"), token,
                Map.of("done", true)).andExpect(status().isOk());
        JsonNode weekly = read(send(get("/api/growth/weekly"), token, null).andExpect(status().isOk()));
        assertThat(weekly.get("chainActionsCount").asInt()).isEqualTo(2);
        assertThat(weekly.get("chainActionsDone").asInt()).isEqualTo(1);
        assertThat(weekly.get("chains").size()).isZero();
        assertThat(weekly.get("chainTakes").asInt()).isZero();

        // DC-NFR-05: every week's action is in the account export.
        JsonNode export = read(send(get("/api/account/export"), token, null).andExpect(status().isOk()));
        assertThat(export.get("growth").get("chainWeekActions").size()).isEqualTo(4);
    }

    @Test
    void fullCheckScoresBuildAHistoryAndTheSupportBoxGetsTheHelpLines() throws Exception {
        String email = email("scores");
        String token = user(email);
        long userId = userId(email);
        // A take two months ago: every chain at 9, fear at 10 and the focus.
        jdbc.update("insert into chain_full_checks (user_id, taken_on, answers, scores, focus_chain, created_at, updated_at)"
                + " values (?, ?, ?, '9,10,9,9,9,9', 'fearScore', ?, ?)", userId, Date.valueOf(today().minusDays(60)),
                String.join(",", Collections.nCopies(18, "9")), now(), now());

        JsonNode checks = read(send(get("/api/growth/chain-full-checks"), token, null).andExpect(status().isOk()));
        assertThat(checks.get("canTake").asBoolean()).isTrue();
        assertThat(checks.get("helpLines").asString()).isNotBlank();
        List<Integer> answers = new ArrayList<>(Collections.nCopies(18, 5));
        answers.set(0, 10);
        send(post("/api/growth/chain-full-checks"), token, Map.of("answers", answers)).andExpect(status().isOk());

        JsonNode plans = read(send(get("/api/growth/chain-plans"), token, null).andExpect(status().isOk()));
        JsonNode fear = plan(plans, "fearScore");
        assertThat(fear.get("scoreHistory").size()).isEqualTo(2);
        assertThat(fear.get("scoreHistory").get(0).asInt()).isEqualTo(10);
        assertThat(fear.get("scoreHistory").get(1).asInt()).isEqualTo(5);

        JsonNode weekly = read(send(get("/api/growth/weekly"), token, null).andExpect(status().isOk()));
        assertThat(weekly.get("chainTakes").asInt()).isEqualTo(2);
        JsonNode chains = weekly.get("chains");
        assertThat(chains.size()).isEqualTo(6);
        assertThat(chains.get(1).get("chainKey").asString()).isEqualTo("fearScore");
        assertThat(chains.get(1).get("first").asInt()).isEqualTo(10);
        assertThat(chains.get(1).get("latest").asInt()).isEqualTo(5);
        assertThat(chains.get(0).get("latest").asInt()).isEqualTo(7);
        assertThat(chains.get(0).get("focus").asBoolean()).isTrue();
    }

    @Test
    void theNextDreamStepIsTheSameOnTodayTheDailyLogAndTheMorningReminder() throws Exception {
        when(reminderMailer.isConfigured()).thenReturn(true);
        String email = email("next-step");
        String token = user(email);
        LocalDate today = today();
        // No current dream: nothing to suggest.
        send(get("/api/daily-log/next-dream-step"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dreamId").doesNotExist())
                .andExpect(jsonPath("$.step").doesNotExist())
                .andExpect(jsonPath("$.openSteps.length()").value(0))
                .andExpect(jsonPath("$.hasSteps").value(false));

        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        send(put("/api/dreams/" + branch.dreamId() + "/current"), token, null).andExpect(status().isOk());
        long second = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/steps", Map.of("owner", "Me",
                "goalId", branch.goalId(), "title", "Second step", "description", "d", "sequenceNumber", 2, "complex", false,
                "priority", "HIGH", "targetDate", today.plusMonths(4).toString(), "status", "NOT_STARTED"));

        // D-69-9: nothing planned this week, so the first open step, marked as not planned.
        send(get("/api/daily-log/next-dream-step"), token, null)
                .andExpect(jsonPath("$.dreamId").value(branch.dreamId()))
                .andExpect(jsonPath("$.step.id").value(branch.stepId()))
                .andExpect(jsonPath("$.goalTitle").value("Fixture goal"))
                .andExpect(jsonPath("$.plannedThisWeek").value(false))
                .andExpect(jsonPath("$.chosen").value(false))
                .andExpect(jsonPath("$.openSteps.length()").value(2));
        send(get("/api/daily-log"), token, null)
                .andExpect(jsonPath("$.suggestedStep.id").value(branch.stepId()))
                .andExpect(jsonPath("$.suggestedPlanned").value(false));

        // A step planned this week wins over step order.
        send(put("/api/steps/" + second + "/path"), token, Map.of("activePath", "MAIN", "plannedWeek", today.toString()))
                .andExpect(status().isOk());
        send(get("/api/daily-log/next-dream-step"), token, null)
                .andExpect(jsonPath("$.step.id").value(second))
                .andExpect(jsonPath("$.plannedThisWeek").value(true));
        send(get("/api/daily-log"), token, null)
                .andExpect(jsonPath("$.suggestedStep.id").value(second))
                .andExpect(jsonPath("$.suggestedPlanned").value(true));

        // Choose another: the step picked for today wins while it is open.
        send(put("/api/daily-log/" + today), token, Map.of("topStepId", branch.stepId())).andExpect(status().isOk());
        send(get("/api/daily-log/next-dream-step"), token, null)
                .andExpect(jsonPath("$.step.id").value(branch.stepId()))
                .andExpect(jsonPath("$.chosen").value(true));

        // Q-69-3: the morning reminder carries the same step.
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "morning", true))
                .andExpect(status().isOk());
        clearInvocations(reminderMailer);
        reminderRunner.remindIfDue(userId(email), today.atTime(9, 0).toInstant(ZoneOffset.UTC));
        ArgumentCaptor<ReminderMail> body = ArgumentCaptor.forClass(ReminderMail.class);
        verify(reminderMailer).send(eq(email), body.capture(), any());
        assertThat(body.getValue().text()).contains("Next dream step: ").contains("Fixture step");

        // Every step done: no step, and the reminder line is left out.
        jdbc.update("update vision_steps set status = 'COMPLETED' where goal_id = ?", branch.goalId());
        send(get("/api/daily-log/next-dream-step"), token, null)
                .andExpect(jsonPath("$.dreamId").value(branch.dreamId()))
                .andExpect(jsonPath("$.step").doesNotExist())
                .andExpect(jsonPath("$.plannedThisWeek").value(false))
                .andExpect(jsonPath("$.hasSteps").value(true));
        clearInvocations(reminderMailer);
        reminderRunner.remindIfDue(userId(email), today.plusDays(1).atTime(9, 0).toInstant(ZoneOffset.UTC));
        verify(reminderMailer).send(eq(email), body.capture(), any());
        assertThat(body.getValue().text()).doesNotContain("Next dream step:");
    }

    @Test
    void aCriticismChangeIsTickedWithItsDayAndCountedInTheWeek() throws Exception {
        String token = user(email("criticism"));
        String stranger = user(email("criticism-other"));
        LocalDate today = today();
        long entry = read(send(post("/api/growth/criticism-entries"), token, Map.of("source", "Mentor", "whatSaid", "Too long",
                "changePlanned", "Cut each page by half")).andExpect(status().isCreated())).get("id").asLong();
        String path = "/api/growth/criticism-entries/" + entry + "/change-made";

        send(put(path), token, Map.of("made", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.changeMadeOn").value(today.toString()));
        send(put(path), token, Map.of("made", true, "madeOn", today.plusDays(1).toString()))
                .andExpect(status().isBadRequest());
        send(put(path), token, Map.of("made", true, "madeOn", today.minusDays(2).toString()))
                .andExpect(jsonPath("$.changeMadeOn").value(today.minusDays(2).toString()));
        send(put(path), token, Map.of()).andExpect(status().isBadRequest());
        send(put(path), stranger, Map.of("made", true))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("We could not find this item."));
        assertThat(read(send(get("/api/growth/weekly"), token, null)).get("criticismChangesMade").asInt()).isOne();

        send(put(path), token, Map.of("made", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.changeMadeOn").doesNotExist());
        assertThat(read(send(get("/api/growth/weekly"), token, null)).get("criticismChangesMade").asInt()).isZero();
    }

    @Test
    void aRequestKeepsItsNextStepAndTheMonthCountsItsEngines() throws Exception {
        String token = user(email("request"));
        JsonNode before = read(send(get("/api/growth/monthly"), token, null).andExpect(status().isOk()));
        assertThat(before.get("enginesThisMonth").get("total").asInt()).isEqualTo(5);
        assertThat(before.get("enginesThisMonth").get("persuasion").asBoolean()).isFalse();

        long partner = read(send(post("/api/partners"), token, Map.of("name", "Bank", "supportType", "FINANCIAL",
                "status", "CONTACTED")).andExpect(status().isCreated())).get("id").asLong();
        Map<String, Object> message = new HashMap<>(Map.of("partnerId", partner, "subject", "Loan", "status", "DRAFT",
                "nextStep", "  Book a call next week  "));
        long id = read(send(post("/api/communication-messages"), token, message)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nextStep").value("Book a call next week"))).get("id").asLong();
        // Left out keeps what is saved; blank clears (DC-FR-06).
        message.remove("nextStep");
        send(put("/api/communication-messages/" + id), token, message)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextStep").value("Book a call next week"));
        message.put("nextStep", " ");
        send(put("/api/communication-messages/" + id), token, message)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextStep").doesNotExist());

        JsonNode after = read(send(get("/api/growth/monthly"), token, null).andExpect(status().isOk()));
        assertThat(after.get("enginesThisMonth").get("persuasion").asBoolean()).isTrue();
        assertThat(after.get("enginesThisMonth").get("partnering").asBoolean()).isTrue();
        assertThat(after.get("enginesThisMonth").get("used").asInt()).isEqualTo(2);
    }

    @Test
    void switchingToTheBackupPathRecordsWhenOnlyOnTheSwitch() throws Exception {
        String token = user(email("backup"));
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        String path = "/api/steps/" + branch.stepId() + "/path";
        send(put(path), token, Map.of("backupPath", "Ask a friend", "switchTrigger", "No answer in a week", "activePath", "MAIN"))
                .andExpect(status().isOk());
        assertThat(switchedAt(branch.stepId())).isNull();

        send(put(path), token, Map.of("activePath", "BACKUP")).andExpect(status().isOk());
        Timestamp first = switchedAt(branch.stepId());
        assertThat(first).isNotNull();
        // Saving again on the backup path is not a new switch.
        jdbc.update("update vision_steps set path_switched_at = ? where id = ?", Timestamp.valueOf("2001-01-01 00:00:00"), branch.stepId());
        send(put(path), token, Map.of("activePath", "BACKUP")).andExpect(status().isOk());
        assertThat(switchedAt(branch.stepId())).isEqualTo(Timestamp.valueOf("2001-01-01 00:00:00"));
        // Back to the main path and over again is a new switch.
        send(put(path), token, Map.of("activePath", "MAIN")).andExpect(status().isOk());
        send(put(path), token, Map.of("activePath", "BACKUP")).andExpect(status().isOk());
        assertThat(switchedAt(branch.stepId())).isAfter(Timestamp.valueOf("2001-01-01 00:00:00"));
    }

    // ---- helpers ----

    @Test
    void undoingTheDailyStepTickPutsTheStepBackToItsEarlierStatus() throws Exception {
        String token = user(email("undo"));
        LocalDate today = today();
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        String day = "/api/daily-log/" + today;
        send(put(day), token, Map.of("topStepId", branch.stepId())).andExpect(status().isOk());

        // CEO R3: the tick completes an In progress step, and Undo puts it back to In progress.
        jdbc.update("update vision_steps set status = 'IN_PROGRESS' where id = ?", branch.stepId());
        send(put(day), token, Map.of("stepDone", true)).andExpect(jsonPath("$.entry.stepDone").value(true));
        assertThat(stepStatus(branch.stepId())).isEqualTo("COMPLETED");
        send(put(day), token, Map.of("stepDone", false)).andExpect(jsonPath("$.entry.stepDone").value(false));
        assertThat(stepStatus(branch.stepId())).isEqualTo("IN_PROGRESS");
        // A second Undo changes nothing more.
        send(put(day), token, Map.of("stepDone", false)).andExpect(status().isOk());
        assertThat(stepStatus(branch.stepId())).isEqualTo("IN_PROGRESS");

        // A step changed elsewhere after the tick keeps that change.
        send(put(day), token, Map.of("stepDone", true)).andExpect(status().isOk());
        jdbc.update("update vision_steps set status = 'PAUSED' where id = ?", branch.stepId());
        send(put(day), token, Map.of("stepDone", false)).andExpect(status().isOk());
        assertThat(stepStatus(branch.stepId())).isEqualTo("PAUSED");

        // A step already Completed before the tick stays Completed after Undo.
        jdbc.update("update vision_steps set status = 'COMPLETED' where id = ?", branch.stepId());
        send(put(day), token, Map.of("stepDone", true)).andExpect(status().isOk());
        send(put(day), token, Map.of("stepDone", false)).andExpect(jsonPath("$.entry.stepDone").value(false));
        assertThat(stepStatus(branch.stepId())).isEqualTo("COMPLETED");
    }

    private String stepStatus(long stepId) {
        return jdbc.queryForObject("select status from vision_steps where id = ?", String.class, stepId);
    }

    private void oldPlan(long userId, String chainKey, String weekAction) {
        jdbc.update("insert into chain_plans (user_id, chain_key, week_action, status, created_at, updated_at)"
                + " values (?, ?, ?, 'IN_PROGRESS', ?, ?)", userId, chainKey, weekAction, now(), now());
    }

    private static Map<String, Object> planBody(String weekAction) {
        Map<String, Object> body = new HashMap<>();
        body.put("weekAction", weekAction);
        body.put("status", "IN_PROGRESS");
        return body;
    }

    private static JsonNode plan(JsonNode plans, String chainKey) {
        for (JsonNode plan : plans) {
            if (plan.get("chainKey").asString().equals(chainKey)) {
                return plan;
            }
        }
        throw new AssertionError("No plan " + chainKey);
    }

    private int rows(long userId) {
        return jdbc.queryForObject("select count(*) from chain_week_actions where user_id = ?", Integer.class, userId);
    }

    private Timestamp switchedAt(long stepId) {
        return jdbc.queryForObject("select path_switched_at from vision_steps where id = ?", Timestamp.class, stepId);
    }

    private static Timestamp now() {
        return new Timestamp(System.currentTimeMillis());
    }

    private static String email(String prefix) {
        return "v69-" + prefix + "-" + System.nanoTime() + "@example.com";
    }

    private String user(String email) throws Exception {
        String token = objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V69 User", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
        send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "UTC")).andExpect(status().isOk());
        return token;
    }

    private long userId(String email) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }

    private static LocalDate monday(LocalDate date) {
        return date.minusDays(date.getDayOfWeek().getValue() - 1L);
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
}
