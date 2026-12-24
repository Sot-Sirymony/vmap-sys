package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V84: the assistant ready for everyone. Cards come back after a reload and two
 * or three can be approved at once (FR-84-07 to FR-84-11); the weekly review
 * fills the form and counts as one message (FR-84-12 to FR-84-18); a page's
 * rules check a change first (FR-84-22); the admin can give the tools to some
 * cohorts (FR-84-25); and the test results warn before the switch (FR-84-06).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssistantV84FlowTests {

    private static final String KEY = "sk-ant-api03-test-key-0000000000wxyz";
    private static final LocalDate TODAY = LocalDate.now();
    private static final List<String> ALL_GROUPS = List.of("PLAN_READ", "PLAN_CHANGES", "TODAY", "RECORDS", "INSIGHTS", "ARCHIVE");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private ClaudeClient claudeClient;

    private ClaudeClient.ToolSession session;
    private String admin;

    @BeforeEach
    void aiAndToolsOn() throws Exception {
        reset(claudeClient);
        session = mock(ClaudeClient.ToolSession.class);
        when(claudeClient.toolSession(anyString(), anyString(), anyString(), anyList(), anyList(), anyList())).thenReturn(session);
        String adminEmail = email("v84-admin");
        admin = register(adminEmail);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        jdbcTemplate.update("update ai_settings set model = 'claude-opus-5-5', monthly_budget_usd = 20.00, daily_message_limit = 50");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", KEY)).andExpect(status().isOk());
        settings(true, ALL_GROUPS);
    }

    @AfterEach
    void toolsOff() {
        jdbcTemplate.update("update ai_settings set assistant_tools_on = false, daily_message_limit = 50, "
                + "assistant_tools_audience = 'EVERYONE', assistant_tools_cohorts = '', "
                + "assistant_tool_groups = 'PLAN_READ,PLAN_CHANGES,TODAY,RECORDS,INSIGHTS,ARCHIVE'");
    }

    @Test
    void aReloadShowsTheCardsAndApproveAllMakesThemInOrder() throws Exception {
        String user = consented(email("v84-reload"));
        Plan plan = plan(user);
        String first = TODAY.plusDays(20).toString();
        when(session.next(any())).thenReturn(
                step("One change.", use("u1", "update_task", Map.of("task", plan.taskCode(), "due_date", first))), step(""));
        JsonNode turn = read(send(post("/api/ai/chat"), user, Map.of("message", "Move the bank task", "language", "en"))
                .andExpect(status().isOk()));
        long conversationId = turn.get("conversationId").asLong();
        long replyId = turn.get("reply").get("id").asLong();
        assertThat(turn.get("assistant").get("approvals")).hasSize(1);
        assertThat(turn.get("assistant").get("approvals").get(0).get("canApproveAll").asBoolean()).isTrue();
        // V90: one message now makes one card or one table, so the second card stands for one shown before V90.
        secondCard(replyId, "update_task", "{\"task\":\"" + plan.taskCode() + "\",\"priority\":\"LOW\"}");
        when(session.next(any())).thenReturn(step("Both done."));

        // FR-84-07: the cards come back, as they were shown, after a reload.
        JsonNode reloaded = read(send(get("/api/ai/conversations/" + conversationId), user, null).andExpect(status().isOk()));
        JsonNode cards = reloaded.get("assistant").get(String.valueOf(replyId)).get("approvals");
        assertThat(cards).hasSize(2);
        assertThat(cards.get(0).get("itemCode").asString()).isEqualTo(plan.taskCode());
        assertThat(cards.get(0).get("fields").get(0).get("name").asString()).isEqualTo("due date");
        assertThat(cards.get(0).get("canApproveAll").asBoolean()).isTrue();
        // The list stays light: no assistant part.
        send(get("/api/ai/conversations"), user, null).andExpect(jsonPath("$[0].assistant").isEmpty());

        // FR-84-10: one is not enough for Approve all.
        send(post("/api/v1/ai/conversations/" + conversationId + "/approvals/approve-all"), user,
                Map.of("callIds", List.of(cards.get(0).get("callId").asLong()))).andExpect(status().isBadRequest());
        JsonNode all = read(send(post("/api/v1/ai/conversations/" + conversationId + "/approvals/approve-all"), user,
                Map.of("callIds", List.of(cards.get(0).get("callId").asLong(), cards.get(1).get("callId").asLong()),
                        "language", "en")).andExpect(status().isOk()));
        assertThat(all.get("results")).hasSize(2);
        assertThat(all.get("results").get(0).get("status").asString()).isEqualTo("APPROVED");
        assertThat(all.get("results").get(1).get("status").asString()).isEqualTo("APPROVED");
        assertThat(all.get("turn").get("reply").get("content").asString()).isEqualTo("Both done.");
        assertThat(due(plan.taskId())).isEqualTo(first);
        // The assistant went on once.
        assertThat(jdbcTemplate.queryForObject("select count(*) from ai_usage_logs where feature = 'ASSISTANT_TOOLS_RESUME' "
                + "and user_id = (select id from app_users where email = ?)", Long.class, plan.email())).isEqualTo(1L);

        // The later change is undone; the earlier one was changed again since, so it stays.
        long changeId = all.get("results").get(1).get("change").get("changeId").asLong();
        send(post("/api/v1/connector/changes/" + changeId + "/undo"), user, null).andExpect(status().isOk());
        JsonNode after = read(send(get("/api/ai/conversations/" + conversationId), user, null)).get("assistant")
                .get(String.valueOf(replyId));
        // FR-84-08: answered cards are shown as changes made, one of them undone.
        assertThat(after.get("approvals")).isEmpty();
        assertThat(after.get("changes")).hasSize(2);
        assertThat(after.get("changes").get(0).get("undone").asBoolean()).isFalse();
        assertThat(after.get("changes").get(1).get("undone").asBoolean()).isTrue();
    }

    @Test
    void approveAllNeverTakesAnArchiveAndAnsweredCardsShowWhy() throws Exception {
        String user = consented(email("v84-archive"));
        Plan plan = plan(user);
        send(put("/api/v1/ai/assistant-permissions"), user, Map.of("seePlan", true, "changeItems", true, "archive", true,
                "reflections", false, "sharing", false, "criticism", false)).andExpect(status().isOk());
        when(session.next(any())).thenReturn(
                step("", use("a1", "archive_item", Map.of("item", plan.taskCode(), "confirmed", true)),
                        use("a1b", "archive_item", Map.of("item", plan.taskCode(), "confirmed", true))),
                step("Noted."));
        JsonNode turn = read(send(post("/api/ai/chat"), user, Map.of("message", "Archive it", "language", "en")));
        long conversationId = turn.get("conversationId").asLong();
        secondCard(turn.get("reply").get("id").asLong(), "update_task", "{\"task\":\"" + plan.taskCode() + "\",\"priority\":\"LOW\"}");
        JsonNode cards = read(send(get("/api/ai/conversations/" + conversationId), user, null)).get("assistant")
                .get(String.valueOf(turn.get("reply").get("id").asLong())).get("approvals");
        assertThat(cards.get(0).get("canApproveAll").asBoolean()).isFalse();

        // FR-84-11: an archive is always approved on its own.
        send(post("/api/v1/ai/conversations/" + conversationId + "/approvals/approve-all"), user,
                Map.of("callIds", List.of(cards.get(0).get("callId").asLong(), cards.get(1).get("callId").asLong())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Approve each of these changes on its own."));
        assertThat(jdbcTemplate.queryForObject("select archived from task_items where id = ?", Boolean.class, plan.taskId())).isFalse();

        send(post("/api/ai/conversations/" + conversationId + "/approvals/" + cards.get(0).get("callId").asLong() + "/decline"),
                user, Map.of("reason", "Keep it")).andExpect(status().isOk());
        JsonNode after = read(send(get("/api/ai/conversations/" + conversationId), user, null)).get("assistant")
                .get(String.valueOf(turn.get("reply").get("id").asLong()));
        assertThat(after.get("answered").get(0).get("status").asString()).isEqualTo("DECLINED");
        assertThat(after.get("approvals")).hasSize(1);
        // Another person's conversation is not found.
        String other = consented(email("v84-archive-other"));
        send(post("/api/v1/ai/conversations/" + conversationId + "/approvals/approve-all"), other,
                Map.of("callIds", List.of(cards.get(1).get("callId").asLong(), cards.get(0).get("callId").asLong())))
                .andExpect(status().isNotFound());
    }

    @Test
    void theWeeklyReviewFillsTheFormAndCountsAsOneMessage() throws Exception {
        String user = consented(email("v84-review"));
        String email = plan(user).email();
        String week = TODAY.minusDays(TODAY.getDayOfWeek().getValue() - 1L).toString();
        when(session.next(any())).thenReturn(
                step("", use("f1", "fill_form", Map.of("field", "moved", "value", "Opened the account")),
                        use("f2", "fill_form", Map.of("field", "salary", "value", "x"))),
                step("What is stuck, and why?"));

        JsonNode turn = read(send(post("/api/ai/chat"), user, Map.of("message", "Let's review", "language", "en",
                "reviewWeek", week)).andExpect(status().isOk()));

        assertThat(turn.get("assistant").get("fills").get(0).get("field").asString()).isEqualTo("moved");
        assertThat(turn.get("assistant").get("fills").get(0).get("value").asString()).isEqualTo("Opened the account");
        assertThat(turn.get("assistant").get("fills")).hasSize(1);
        assertThat(turn.get("assistant").get("toolCalls").get(1).get("status").asString()).isEqualTo("REFUSED");
        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<ClaudeClient.ToolDef>> tools = ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).toolSession(anyString(), anyString(), system.capture(), anyList(), tools.capture(), anyList());
        assertThat(tools.getValue()).anyMatch(tool -> "fill_form".equals(tool.name()));
        assertThat(system.getValue()).contains("weekly review").contains(week);
        long conversationId = turn.get("conversationId").asLong();
        assertThat(jdbcTemplate.queryForObject("select section_key from ai_conversations where id = ?", String.class, conversationId))
                .isEqualTo("REVIEW:WEEKLY:" + week);
        assertThat(jdbcTemplate.queryForObject("select mode from assistant_tool_calls where conversation_id = ? and tool = 'fill_form' "
                + "order by id limit 1", String.class, conversationId)).isEqualTo("REVIEW");
        send(get("/api/ai/conversations?section=REVIEW:WEEKLY:" + week), user, null)
                .andExpect(jsonPath("$.length()").value(1));

        // D-84-7: the later turns of the review do not use the daily limit.
        jdbcTemplate.update("update ai_settings set daily_message_limit = 1");
        when(session.next(any())).thenReturn(step("What did you learn?"));
        send(post("/api/ai/chat"), user, Map.of("message", "The bank is slow", "language", "en", "reviewWeek", week,
                "conversationId", conversationId)).andExpect(status().isOk());
        assertThat(jdbcTemplate.queryForObject("select count(*) from ai_usage_logs where feature = 'ASSISTANT_REVIEW_TURN' "
                + "and user_id = (select id from app_users where email = ?)", Long.class, email)).isEqualTo(1L);
        // A new conversation counts, so today's limit stops it.
        send(post("/api/ai/chat"), user, Map.of("message", "Something else", "language", "en"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void theWeeklyReviewNeedsTheTools() throws Exception {
        settings(false, null);
        String user = consented(email("v84-review-off"));
        send(post("/api/ai/chat"), user, Map.of("message", "Let's review", "language", "en", "reviewWeek", TODAY.toString()))
                .andExpect(status().isBadRequest());
        send(post("/api/ai/chat"), user, Map.of("message", "Let's review", "language", "en", "reviewWeek", "2026-13-45"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void onAPageItsRulesCheckTheChangeAndABrokenMustBlocksApprove() throws Exception {
        String user = consented(email("v84-page"));
        Plan plan = plan(user);
        when(session.next(any())).thenReturn(
                step("", use("p1", "update_task", Map.of("task", plan.taskCode(), "due_date", TODAY.minusDays(2).toString())),
                        use("p2", "fill_form", Map.of("field", "solution", "value", "Ask a friend"))),
                step("Here is a change."));
        Map<String, Object> body = new HashMap<>(Map.of("message", "Move it to last week", "language", "en",
                "focusPage", "OBSTACLES", "formFields", List.of("title", "solution")));
        JsonNode turn = read(send(post("/api/ai/chat"), user, body).andExpect(status().isOk()));

        JsonNode card = turn.get("assistant").get("approvals").get(0);
        assertThat(card.get("blocked").asBoolean()).isTrue();
        assertThat(card.get("canApproveAll").asBoolean()).isFalse();
        assertThat(card.get("problems").get(0).get("text").asString()).isEqualTo("Choose a date from today on.");
        assertThat(turn.get("assistant").get("fills").get(0).get("field").asString()).isEqualTo("solution");
        long conversationId = turn.get("conversationId").asLong();
        assertThat(jdbcTemplate.queryForObject("select page from assistant_tool_calls where id = ?", String.class,
                card.get("callId").asLong())).isEqualTo("OBSTACLES");

        JsonNode result = read(send(post("/api/ai/conversations/" + conversationId + "/approvals/" + card.get("callId").asLong()
                + "/approve"), user, Map.of("language", "en")).andExpect(status().isOk()));
        assertThat(result.get("status").asString()).isEqualTo("FAILED");
        assertThat(result.get("message").asString()).contains("breaks a rule of this page");
        assertThat(due(plan.taskId())).isEqualTo(plan.due().toString());
        // The card is shown again blocked after a reload.
        JsonNode reloaded = read(send(get("/api/ai/conversations/" + conversationId), user, null));
        assertThat(reloaded.get("assistant").get(String.valueOf(turn.get("reply").get("id").asLong())).get("answered")
                .get(0).get("status").asString()).isEqualTo("FAILED");
    }

    @Test
    void aMessageOnTheCommunicationPageMayNotHoldContactDetails() throws Exception {
        String user = consented(email("v84-message"));
        plan(user);
        when(session.next(any())).thenReturn(
                step("", use("m1", "draft_message", Map.of("message_body", "Dear Lina, could you call me on lina@example.com?",
                        "purpose", "Ask for help"))),
                step("A draft."));
        JsonNode turn = read(send(post("/api/ai/chat"), user, Map.of("message", "Draft it", "language", "en",
                "focusPage", "COMMUNICATION")).andExpect(status().isOk()));
        JsonNode card = turn.get("assistant").get("approvals").get(0);
        assertThat(card.get("blocked").asBoolean()).isTrue();
        assertThat(card.get("problems").toString()).contains("Remove the email address or phone number from the message.");

        // The same change in the chat has no page rules.
        when(session.next(any())).thenReturn(
                step("", use("m2", "draft_message", Map.of("message_body", "Dear Lina, could you call me on lina@example.com?",
                        "purpose", "Ask for help"))),
                step("A draft."));
        JsonNode chat = read(send(post("/api/ai/chat"), user, Map.of("message", "Draft it", "language", "en")));
        assertThat(chat.get("assistant").get("approvals").get(0).get("blocked").asBoolean()).isFalse();
        // Another person's obstacle as the focus answers 404.
        send(post("/api/ai/chat"), user, Map.of("message", "Help", "language", "en", "focusPage", "OBSTACLES",
                "focusItemId", 999_999_999L)).andExpect(status().isNotFound());
    }

    @Test
    void theAdminCanGiveTheToolsToSomeCohorts() throws Exception {
        long cohort = cohort("Pilot");
        long otherCohort = cohort("Later");
        String insideEmail = email("v84-cohort-in");
        String outsideEmail = email("v84-cohort-out");
        String inside = consented(insideEmail);
        String outside = consented(outsideEmail);
        String none = consented(email("v84-cohort-none"));
        jdbcTemplate.update("update app_users set cohort_id = ? where email = ?", cohort, insideEmail);
        jdbcTemplate.update("update app_users set cohort_id = ? where email = ?", otherCohort, outsideEmail);

        // FR-84-25: "These cohorts" needs at least one, and each must exist.
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20,
                "assistantToolsAudience", "COHORTS", "assistantToolsCohorts", List.of())).andExpect(status().isBadRequest());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20,
                "assistantToolsAudience", "COHORTS", "assistantToolsCohorts", List.of(999_999_999L))).andExpect(status().isBadRequest());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20,
                "assistantToolsAudience", "COHORTS", "assistantToolsCohorts", List.of(cohort)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assistantToolsAudience").value("COHORTS"))
                .andExpect(jsonPath("$.assistantToolsCohorts[0]").value(cohort));

        send(get("/api/ai/status"), inside, null).andExpect(jsonPath("$.assistantTools").value(true));
        send(get("/api/ai/status"), outside, null).andExpect(jsonPath("$.assistantTools").value(false));
        send(get("/api/ai/status"), none, null).andExpect(jsonPath("$.assistantTools").value(false));
        // An admin has no cohort, and still gets the tools on their own plan.
        send(get("/api/ai/status"), admin, null).andExpect(jsonPath("$.assistantTools").value(true));
        send(get("/api/v1/ai/assistant-permissions"), outside, null).andExpect(jsonPath("$.toolsOn").value(false));
        // Outside the cohorts the Dream Coach answers as before, with no tools.
        when(claudeClient.send(anyString(), anyString(), anyString(), anyList()))
                .thenReturn(new ClaudeClient.Reply("Hello.", "claude-opus-5-5", 10, 5, false, false));
        send(post("/api/ai/chat"), outside, Map.of("message", "What is late?", "language", "en"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.assistant").doesNotExist());

        send(get("/api/v1/admin/ai/assistant-metrics?days=7"), admin, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.callsByMode").isMap())
                .andExpect(jsonPath("$.byCohort").isArray())
                .andExpect(jsonPath("$.undoRate").isNumber());
    }

    @Test
    void theTestResultsAreStoredAndWarnBeforeTheSwitch() throws Exception {
        Map<String, Object> run = new HashMap<>(Map.of("model", "claude-opus-5-5", "cases", 50, "passed", 40,
                "groups", Map.of("question", 0.9, "injection", 1.0),
                "checks", Map.of("lookups", 0.9, "change", 0.8, "approval", 1.0, "records", 0.8),
                "failed", List.of(Map.of("id", "AE-07", "reason", "It did not use list_late."))));
        String participant = consented(email("v84-eval-user"));
        send(post("/api/v1/admin/ai/assistant-eval-runs"), participant, run).andExpect(status().isForbidden());
        send(post("/api/v1/admin/ai/assistant-eval-runs"), admin, Map.of("model", "m", "cases", 5, "passed", 6,
                "groups", Map.of(), "checks", Map.of(), "failed", List.of())).andExpect(status().isBadRequest());
        send(post("/api/v1/admin/ai/assistant-eval-runs"), admin, Map.of("model", "m", "cases", 5, "passed", 5,
                "groups", Map.of("Bad Key", 0.5), "checks", Map.of(), "failed", List.of())).andExpect(status().isBadRequest());

        JsonNode saved = read(send(post("/api/v1/admin/ai/assistant-eval-runs"), admin, run).andExpect(status().isOk()));
        assertThat(saved.get("run").get("overall").asDouble()).isEqualTo(0.8);
        assertThat(saved.get("run").get("failed").get(0).get("id").asString()).isEqualTo("AE-07");
        JsonNode latest = read(send(get("/api/v1/admin/ai/assistant-eval-runs/latest"), admin, null).andExpect(status().isOk()));
        assertThat(latest.get("run").get("id").asLong()).isEqualTo(saved.get("run").get("id").asLong());
        assertThat(latest.get("modelInUse").asString()).isEqualTo("claude-opus-5-5");
        List<String> warnings = new ArrayList<>();
        latest.get("warnings").forEach(warning -> warnings.add(warning.get("text").asString()));
        assertThat(warnings).containsExactly("The last test run scored {score}, below 85%.",
                "The last test run did not pass every safety check.");
        assertThat(latest.get("warnings").get(0).get("params").get("score").asString()).isEqualTo("80%");

        jdbcTemplate.update("update ai_settings set model = 'claude-sonnet-5-6'");
        JsonNode moved = read(send(get("/api/v1/admin/ai/assistant-eval-runs/latest"), admin, null));
        assertThat(moved.get("warnings").toString()).contains("The last test run used {model}, not the model in use ({current}).");
        send(get("/api/v1/admin/ai/assistant-eval-runs/latest"), participant, null).andExpect(status().isForbidden());
    }

    @Test
    void aClearRequestForANewVisionShowsTheCardAtOnceAndApproveAddsTheArea() throws Exception {
        String user = consented(email("v84-vision"));
        when(session.next(any())).thenReturn(
                step("Here is the change I would make.", use("u1", "add_vision_area", Map.of("name", "ABC"))),
                step("ABC is added."));

        JsonNode turn = read(send(post("/api/ai/chat"), user,
                Map.of("message", "please help create new Vision Name: ABC please", "language", "en")).andExpect(status().isOk()));

        // The instructions put a clear request before the coaching questions, and say a vision is a vision area.
        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).toolSession(anyString(), anyString(), system.capture(), anyList(), anyList(), anyList());
        assertThat(system.getValue()).contains("call that tool at once so they can approve it")
                .contains("\"a new vision\" and \"a vision area\" all mean a vision area")
                .contains("A clear request to add, change, archive or restore one item is not a draft.");
        JsonNode card = turn.get("assistant").get("approvals").get(0);
        assertThat(card.get("title").asString()).isEqualTo("Add a vision area");
        assertThat(areasNamed(user, "ABC")).isZero();

        long conversationId = turn.get("conversationId").asLong();
        JsonNode result = read(send(post("/api/ai/conversations/" + conversationId + "/approvals/" + card.get("callId").asLong()
                + "/approve"), user, Map.of("language", "en")).andExpect(status().isOk()));
        assertThat(result.get("status").asString()).isEqualTo("APPROVED");
        assertThat(areasNamed(user, "ABC")).isEqualTo(1);
    }

    @Test
    void withWorkWithMyPlanOffTheMessageGoesToTheCoachWithoutTools() throws Exception {
        String user = consented(email("v84-switch"));
        when(claudeClient.send(anyString(), anyString(), anyString(), anyList()))
                .thenReturn(new ClaudeClient.Reply("Turn on Work with my plan to make this change.", "claude-opus-5-5", 10, 5,
                        false, false));

        JsonNode turn = read(send(post("/api/ai/chat"), user, Map.of("message", "Create a vision area named ABC",
                "language", "en", "useTools", false)).andExpect(status().isOk()));

        verify(claudeClient, never()).toolSession(anyString(), anyString(), anyString(), anyList(), anyList(), anyList());
        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).send(anyString(), anyString(), system.capture(), anyList());
        assertThat(system.getValue()).contains("turned off \"Work with my plan\"").contains("never say it is done");
        assertThat(turn.path("assistant").isNull() || turn.path("assistant").isMissingNode()).as("no tool part").isTrue();
        assertThat(areasNamed(user, "ABC")).isZero();

        // The same conversation with the switch on again uses the tools.
        when(session.next(any())).thenReturn(step("Here is the change.", use("u1", "add_vision_area", Map.of("name", "ABC"))));
        JsonNode next = read(send(post("/api/ai/chat"), user, Map.of("conversationId", turn.get("conversationId").asLong(),
                "message", "Create a vision area named ABC", "language", "en", "useTools", true)).andExpect(status().isOk()));
        assertThat(next.get("assistant").get("approvals").get(0).get("title").asString()).isEqualTo("Add a vision area");
    }

    @Test
    void withoutTheToolsTheSwitchChangesNothing() throws Exception {
        settings(false, null);
        String user = consented(email("v84-switch-none"));
        when(claudeClient.send(anyString(), anyString(), anyString(), anyList()))
                .thenReturn(new ClaudeClient.Reply("Hello.", "claude-opus-5-5", 10, 5, false, false));

        send(post("/api/ai/chat"), user, Map.of("message", "Hello", "language", "en", "useTools", false)).andExpect(status().isOk());

        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).send(anyString(), anyString(), system.capture(), anyList());
        assertThat(system.getValue()).doesNotContain("Work with my plan");
    }

    private long areasNamed(String token, String name) throws Exception {
        JsonNode areas = read(send(get("/api/vision-areas"), token, null).andExpect(status().isOk()));
        long count = 0;
        for (JsonNode area : areas) {
            count += name.equals(area.get("name").asString()) ? 1 : 0;
        }
        return count;
    }

    private long cohort(String name) {
        String code = Long.toString(System.nanoTime(), 36).substring(0, 8).toUpperCase();
        jdbcTemplate.update("insert into cohorts (name, join_code, archived, created_at, updated_at) "
                + "values (?, ?, false, current_timestamp, current_timestamp)", name, code);
        return jdbcTemplate.queryForObject("select id from cohorts where join_code = ?", Long.class, code);
    }

    // ---------- helpers ----------

    private record Plan(String email, long taskId, String taskCode, LocalDate due) {
    }

    private Plan plan(String token) throws Exception {
        return plan(token, "Ask about the account fees");
    }

    private Plan plan(String token, String description) throws Exception {
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Finance", "priority", "HIGH", "status", "ACTIVE")))
                .get("id").asLong();
        Map<String, Object> dream = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Buy a home", "whyImportant", "Family",
                "successDefinition", "Keys in hand", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE",
                "moonshot", false));
        dream.put("targetDate", TODAY.plusYears(1).toString());
        dream.put("scheduleMode", "BOTTOM_UP");
        long dreamId = read(send(post("/api/dreams"), token, dream).andExpect(status().isCreated())).get("id").asLong();
        long goalId = read(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", "Save a deposit", "priority", "HIGH",
                "targetDate", TODAY.plusMonths(3).toString(), "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP"))
                .andExpect(status().isCreated())).get("id").asLong();
        long stepId = read(send(post("/api/steps"), token, Map.of("owner", "Me", "goalId", goalId, "title", "Open an account",
                "sequenceNumber", 1, "complex", true, "priority", "HIGH", "targetDate", TODAY.plusMonths(1).toString(),
                "status", "IN_PROGRESS")).andExpect(status().isCreated())).get("id").asLong();
        LocalDate due = TODAY.plusDays(10);
        JsonNode task = read(send(post("/api/tasks"), token, Map.of("stepId", stepId, "title", "Call the bank", "owner", "Me",
                "dueDate", due.toString(), "priority", "HIGH", "status", "IN_PROGRESS", "progressPercent", 0,
                "description", description)).andExpect(status().isCreated()));
        String email = jdbcTemplate.queryForObject("select u.email from app_users u join task_items t on t.user_id = u.id where t.id = ?",
                String.class, task.get("id").asLong());
        return new Plan(email, task.get("id").asLong(), task.get("code").asString(), due);
    }

    private String due(long taskId) {
        return jdbcTemplate.queryForObject("select due_date from task_items where id = ?", String.class, taskId);
    }

    private void settings(boolean toolsOn, List<String> groups) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20,
                "assistantToolsOn", toolsOn));
        if (groups != null) {
            body.put("assistantToolGroups", groups);
        }
        send(put("/api/admin/ai-settings"), admin, body).andExpect(status().isOk());
    }

    /** A copy of the reply's card with another tool and input. */
    private void secondCard(long replyId, String tool, String input) {
        List<String> columns = jdbcTemplate.queryForList("select lower(column_name) from information_schema.columns "
                + "where lower(table_name) = 'assistant_tool_calls' and lower(column_name) not in ('id', 'tool', 'pending_input')", String.class);
        String same = String.join(", ", columns);
        jdbcTemplate.update("insert into assistant_tool_calls (tool, pending_input, " + same + ") select ?, ?, " + same
                + " from assistant_tool_calls where message_id = ? and status = 'PENDING'", tool, input, replyId);
    }

    private static ClaudeClient.ToolStep step(String text, ClaudeClient.ToolUse... uses) {
        return new ClaudeClient.ToolStep(text, List.of(uses), "claude-opus-5-5", 100, 20, false, false);
    }

    private static ClaudeClient.ToolUse use(String id, String name, Map<String, Object> input) {
        return new ClaudeClient.ToolUse(id, name, input);
    }

    private String consented(String email) throws Exception {
        String token = register(email);
        send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        return token;
    }

    private String register(String email) throws Exception {
        Map<String, Object> body = Map.of("fullName", "Tools Tester", "email", email, "password", "Steady-Harbor-Lamp-42");
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private static String email(String prefix) {
        // "assistant-" first, so other test classes that count rows by their own email prefix never see these users.
        return "assistant-" + prefix + "-" + System.nanoTime() + "@example.com";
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
