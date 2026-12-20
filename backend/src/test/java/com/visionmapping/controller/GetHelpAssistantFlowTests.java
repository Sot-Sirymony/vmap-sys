package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.ClaudeClient;
import com.visionmapping.service.ai.GetHelpDrafts;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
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

/** V40 (BRD 40): the Get help assistant, with Claude mocked. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GetHelpAssistantFlowTests {

    private static final String KEY = "sk-ant-api03-test-key-0000000000wxyz";
    private static final LocalDate TODAY = LocalDate.now(ZoneId.systemDefault());
    private static final String PATH = "/api/v1/ai/get-help";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private ClaudeClient claudeClient;

    @BeforeEach
    void aiOnWithAKey() throws Exception {
        reset(claudeClient);
        String admin = register(email("gethelp-admin"));
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'gethelp-admin-%'");
        jdbcTemplate.update("update ai_settings set model = 'claude-opus-5-5', plan_model = null, monthly_budget_usd = 20.00, "
                + "daily_message_limit = 100, pages_off = ''");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", KEY)).andExpect(status().isOk());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20))
                .andExpect(status().isOk());
    }

    @Test
    void describeSuggestsTheFourFieldsAndDropsWhatIsNotTheParticipants() throws Exception {
        String user = consented(email("gethelp-describe"));
        Plan plan = plan(user);
        long task = task(user, plan.stepId(), "Run the survey analysis", TODAY.plusDays(10));
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.DescribeDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.DescribeDraft(List.of(), "Can't analyse the survey data", "skill",
                        "They know what to do but have not done it", "HIGH", "The analysis is due soon", plan.stepId(), task,
                        "The survey analysis task")));

        JsonNode answer = assist(user, Map.of("mode", "DESCRIBE", "flowKey", "flow-1",
                "description", "I don't know how to analyse my survey data and my supervisor is away"));
        assertThat(answer.get("describe").get("obstacleType").asString()).isEqualTo("SKILL");
        assertThat(answer.get("describe").get("severity").asString()).isEqualTo("HIGH");
        assertThat(answer.get("describe").get("stepId").asLong()).isEqualTo(plan.stepId());
        assertThat(answer.get("describe").get("taskId").asLong()).isEqualTo(task);
        assertThat(answer.get("requestId").asLong()).isPositive();

        // GA-R-01 and GA-R-02: another user's task and a made-up type are left out.
        String other = consented(email("gethelp-describe-other"));
        long foreign = task(other, plan(other).stepId(), "Not yours", TODAY.plusDays(3));
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.DescribeDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.DescribeDraft(List.of(), "Title", "LAZINESS", "", "MEDIUM", "", 0L, foreign, "")));
        JsonNode dropped = assist(user, Map.of("mode", "DESCRIBE", "flowKey", "flow-1",
                "description", "I keep failing to finish the survey analysis for my chapter"));
        assertThat(dropped.get("describe").get("obstacleType").isNull()).isTrue();
        assertThat(dropped.get("describe").get("taskId").isNull()).isTrue();
        assertThat(failed(dropped)).contains("GA-R-01", "GA-R-02");
    }

    @Test
    void describeAsksInsteadOfGuessing() throws Exception {
        String user = consented(email("gethelp-vague"));
        JsonNode answer = assist(user, Map.of("mode", "DESCRIBE", "flowKey", "flow-v", "description", "stuck"));
        assertThat(answer.get("questions")).hasSize(3);
        assertThat(answer.get("describe").isNull()).isTrue();
        verifyNoInteractions(claudeClient);

        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.DescribeDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.DescribeDraft(List.of("Is it about time or about knowing how?"), "", "", "", "",
                        "", null, null, "")));
        JsonNode asked = assist(user, Map.of("mode", "DESCRIBE", "flowKey", "flow-v",
                "description", "things are not going well with the work at all lately"));
        assertThat(asked.get("questions").get(0).asString()).isEqualTo("Is it about time or about knowing how?");
    }

    @Test
    void matchRanksOnlyTheParticipantsHelpersAndIdeasNameNoOne() throws Exception {
        String user = consented(email("gethelp-match"));
        long helper = helper(user, Map.of("category", "SKILL", "kind", "COURSE", "name", "Survey stats course"));
        long partner = partner(user, "Dr Lina", "Statistics expert", "EXPERT");
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.MatchDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.MatchDraft(List.of(
                        new GetHelpDrafts.RankDraft("P" + partner, "GOOD", "A statistics expert"),
                        new GetHelpDrafts.RankDraft("H" + helper, "possible", "Teaches the basics"),
                        new GetHelpDrafts.RankDraft("H999999", "GOOD", "Not listed")), List.of(
                        new GetHelpDrafts.IdeaDraft("PERSON", "a statistician at your university", "Can check the method"),
                        new GetHelpDrafts.IdeaDraft("ORGANIZATION", "the Phnom Penh Data Institute", "Runs clinics"),
                        new GetHelpDrafts.IdeaDraft("SPACESHIP", "a rocket", "")))));

        JsonNode answer = assist(user, Map.of("mode", "MATCH", "flowKey", "flow-m", "title", "Can't analyse the survey",
                "obstacleType", "SKILL", "severity", "HIGH"));
        JsonNode ranked = answer.get("match").get("ranked");
        assertThat(ranked).hasSize(2);
        assertThat(ranked.get(0).get("partnerId").asLong()).isEqualTo(partner);
        assertThat(ranked.get(1).get("helperId").asLong()).isEqualTo(helper);
        assertThat(ranked.get(1).get("fit").asString()).isEqualTo("POSSIBLE");
        JsonNode ideas = answer.get("match").get("ideas");
        assertThat(ideas).hasSize(1);
        assertThat(ideas.get(0).get("description").asString()).isEqualTo("a statistician at your university");
        assertThat(failed(answer)).contains("GA-R-01", "GA-R-02", "GA-R-05");
    }

    @Test
    void theMessageIsAskedAgainWithoutInventedFactsAndChecked() throws Exception {
        String user = consented(email("gethelp-message"));
        Plan plan = plan(user);
        long partner = partner(user, "Dr Lina", "Statistics expert", "EXPERT");
        long helper = helper(user, Map.of("category", "SKILL", "kind", "PERSON", "name", "Dr Lina", "partnerId", partner));
        long obstacle = obstacle(user, plan.stepId(), helper);
        String clean = "Dear Lina,\nI am working on the concept note and I am stuck analysing my survey data. "
                + "Could you spare 30 minutes to review my analysis plan? Your eye for statistics would help me get the method right, "
                + "and you may enjoy seeing an early study take shape. With your help I can finish the analysis section this month. "
                + "Would a short call next week suit you?\nBest regards,\nTester";
        String invented = clean.replace("30 minutes", "45 minutes with Professor Kim");
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.MessageDraft.class)))
                .thenReturn(structured(message(invented))).thenReturn(structured(message(clean)));

        JsonNode answer = assist(user, Map.of("mode", "REQUEST_MESSAGE", "flowKey", "flow-r", "obstacleId", obstacle, "helperId", helper,
                "request", "30 minutes to review my analysis plan"));
        verify(claudeClient, times(2)).structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.MessageDraft.class));
        verify(claudeClient).structured(anyString(), anyString(), anyString(), contains("Do not mention these"),
                eq(GetHelpDrafts.MessageDraft.class));
        assertThat(answer.get("message").get("body").asString()).contains("30 minutes").doesNotContain("Kim");
        assertThat(answer.get("message").get("flagged")).isEmpty();
        assertThat(failed(answer)).doesNotContain("GA-R-05", "GA-R-09");

        // Both answers invent: the facts stay flagged as a Must failure.
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.MessageDraft.class)))
                .thenReturn(structured(message(invented)));
        JsonNode flagged = assist(user, Map.of("mode", "REQUEST_MESSAGE", "flowKey", "flow-r", "obstacleId", obstacle, "helperId", helper,
                "request", "30 minutes to review my analysis plan"));
        assertThat(texts(flagged.get("message").get("flagged"))).contains("45", "Professor", "Kim");
        assertThat(failed(flagged)).contains("GA-R-05");
    }

    @Test
    void aMessageWithNothingToGoOnAsksFirstAndAResourceGetsACheckedTask() throws Exception {
        String user = consented(email("gethelp-task"));
        Plan plan = plan(user);
        long partner = partner(user, "Mr Dara", "Colleague", "COLLEAGUE");
        long person = helper(user, Map.of("category", "SKILL", "kind", "PERSON", "name", "Mr Dara", "partnerId", partner));
        long book = helper(user, Map.of("category", "SKILL", "kind", "BOOK", "name", "Discovering Statistics"));
        long obstacle = obstacle(user, plan.stepId(), person, book);

        JsonNode asked = assist(user, Map.of("mode", "REQUEST_MESSAGE", "flowKey", "flow-t", "obstacleId", obstacle, "helperId", person));
        assertThat(asked.get("questions")).hasSize(2);
        verifyNoInteractions(claudeClient);

        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.TaskDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.TaskDraft("Read chapter 5 of Discovering Statistics",
                        TODAY.minusDays(2).toString(), 100.0, "Soon")));
        JsonNode task = assist(user, Map.of("mode", "REQUEST_TASK", "flowKey", "flow-t", "obstacleId", obstacle, "helperId", book));
        assertThat(task.get("task").get("dueDate").isNull()).isTrue();
        assertThat(task.get("task").get("estimatedHours").isNull()).isTrue();
        assertThat(task.get("task").get("stepId").asLong()).isEqualTo(plan.stepId());
        assertThat(failed(task)).contains("GA-R-03");

        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.TaskDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.TaskDraft("Read chapter 5 of Discovering Statistics",
                        plan.stepDate().plusDays(5).toString(), 3.0, "After the step")));
        JsonNode late = assist(user, Map.of("mode", "REQUEST_TASK", "flowKey", "flow-t", "obstacleId", obstacle, "helperId", book));
        assertThat(late.get("task").get("dueDate").asString()).isEqualTo(plan.stepDate().plusDays(5).toString());
        assertThat(failed(late)).contains("GA-R-04").doesNotContain("GA-R-03");
    }

    @Test
    void followUpWarnsWhenItIsAfterTheDateItProtects() throws Exception {
        String user = consented(email("gethelp-follow"));
        Plan plan = plan(user);
        long partner = partner(user, "Dr Lina", "Statistics expert", "EXPERT");
        long helper = helper(user, Map.of("category", "SKILL", "kind", "PERSON", "name", "Dr Lina", "partnerId", partner));
        long obstacle = obstacle(user, plan.stepId(), helper);
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.FollowUpDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.FollowUpDraft(plan.stepDate().plusDays(2).toString(), "Later",
                        "Dear Lina, just checking whether you saw my message. Thank you.")));
        JsonNode answer = assist(user, Map.of("mode", "FOLLOW_UP", "flowKey", "flow-f", "obstacleId", obstacle, "helperId", helper,
                "sent", true));
        assertThat(answer.get("followUp").get("followUpNote").asString()).startsWith("Dear Lina");
        assertThat(failed(answer)).contains("GA-R-04").doesNotContain("GA-R-05");
    }

    @Test
    void checkUsesRulesOnlyAndNeedsNoAi() throws Exception {
        String user = register(email("gethelp-check")); // no AI consent: the check still works
        Plan plan = plan(user);
        long partner = partner(user, "Dr Lina", "Statistics expert", "EXPERT");
        long helper = helper(user, Map.of("category", "SKILL", "kind", "PERSON", "name", "Dr Lina", "partnerId", partner));
        long obstacle = obstacle(user, plan.stepId(), helper);
        Map<String, Object> body = new HashMap<>(Map.of("mode", "CHECK", "flowKey", "flow-c", "obstacleId", obstacle, "helperId", helper,
                "request", "", "body", "Hello, please do this ASAP. Professor Kim agrees. Mail me at me@example.com",
                "followUpDate", TODAY.minusDays(1).toString(), "flagged", List.of("Professor Kim")));
        body.put("handled", List.of(Map.of("helperId", helper, "outcome", "TASK")));
        JsonNode answer = assist(user, body);
        assertThat(failed(answer)).contains("GA-R-03", "GA-R-05", "GA-R-06", "GA-R-08", "GA-R-09", "GA-R-10");
        verifyNoInteractions(claudeClient);

        body.put("request", "30 minutes to review my analysis plan");
        body.put("body", "Dear Lina, " + "please ".repeat(70) + "Thank you.");
        body.put("followUpDate", TODAY.plusDays(3).toString());
        body.put("handled", List.of(Map.of("helperId", helper, "outcome", "MESSAGE")));
        assertThat(failed(assist(user, body))).isEmpty();
    }

    @Test
    void callsAreLimitedPerModeAndObstacleAndCrisisWordsNeverReachClaude() throws Exception {
        String user = consented(email("gethelp-limit"));
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.DescribeDraft.class)))
                .thenReturn(structured(new GetHelpDrafts.DescribeDraft(List.of(), "Title", "TIME", "", "LOW", "", null, null, "")));
        Map<String, Object> body = Map.of("mode", "DESCRIBE", "flowKey", "flow-l", "description", "There is never enough time for writing");
        for (int call = 0; call < 4; call++) {
            send(post(PATH), user, body).andExpect(status().isOk());
        }
        send(post(PATH), user, body).andExpect(status().isTooManyRequests());
        // Another dialog run has its own count.
        send(post(PATH), user, Map.of("mode", "DESCRIBE", "flowKey", "flow-l2", "description", "There is never enough time for writing"))
                .andExpect(status().isOk());

        JsonNode crisis = assist(user, Map.of("mode", "DESCRIBE", "flowKey", "flow-x",
                "description", "I want to die, nothing works and I am so tired of all this"));
        assertThat(crisis.get("mode").asString()).isEqualTo("CRISIS");
        assertThat(crisis.get("note").asString()).isNotBlank();
        verify(claudeClient, times(5)).structured(anyString(), anyString(), anyString(), anyString(), eq(GetHelpDrafts.DescribeDraft.class));
    }

    @Test
    void thePageSwitchConsentAndOwnershipAreChecked() throws Exception {
        String owner = consented(email("gethelp-owner"));
        Plan plan = plan(owner);
        long helper = helper(owner, Map.of("category", "SKILL", "kind", "BOOK", "name", "A book"));
        long obstacle = obstacle(owner, plan.stepId(), helper);
        String other = consented(email("gethelp-intruder"));
        send(post(PATH), other, Map.of("mode", "REQUEST_TASK", "flowKey", "f", "obstacleId", obstacle, "helperId", helper))
                .andExpect(status().isNotFound());
        send(post(PATH), register(email("gethelp-noconsent")), Map.of("mode", "DESCRIBE", "flowKey", "f",
                "description", "I don't know how to write the methods section of my paper")).andExpect(status().is4xxClientError());
        // An admin switches the assistant off on its own (BRD 15 AH-FR-57 page switches).
        String admin = register(email("gethelp-admin-switch"));
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'gethelp-admin-switch-%'");
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20,
                "pagesOff", List.of("GET_HELP"))).andExpect(status().isOk());
        JsonNode off = read(send(post(PATH), owner, Map.of("mode", "DESCRIBE", "flowKey", "f",
                "description", "I don't know how to write the methods section of my paper")).andExpect(status().isBadRequest()));
        assertThat(off.toString()).contains("switched off");
        verifyNoInteractions(claudeClient);
    }

    @Test
    void outcomesAndRuleFailuresAreCountedForAdminsWithoutText() throws Exception {
        String user = consented(email("gethelp-outcome"));
        send(post(PATH + "/outcomes"), user, Map.of("mode", "DESCRIBE", "outcome", "USED", "flowKey", "flow-o"))
                .andExpect(status().isNoContent());
        send(post(PATH + "/outcomes"), user, Map.of("mode", "DESCRIBE", "outcome", "WRONG", "flowKey", "flow-o"))
                .andExpect(status().isBadRequest());
        send(get("/api/admin/ai/get-help-accuracy"), user, Map.of()).andExpect(status().isForbidden());

        String admin = register(email("gethelp-admin-metrics"));
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'gethelp-admin-metrics-%'");
        JsonNode metrics = read(send(get("/api/admin/ai/get-help-accuracy?days=7"), admin, Map.of()).andExpect(status().isOk()));
        assertThat(metrics.get("modes")).hasSize(5);
        assertThat(metrics.get("modes").get(0).get("mode").asString()).isEqualTo("DESCRIBE");
        assertThat(metrics.get("modes").get(0).get("used").asLong()).isPositive();
        assertThat(metrics.get("rules")).hasSize(10);
    }

    // ---------- helpers ----------

    private static GetHelpDrafts.MessageDraft message(String body) {
        return new GetHelpDrafts.MessageDraft(List.of(), "Could you help with my survey analysis?", "Help with the survey analysis",
                "30 minutes to review my analysis plan", "You may enjoy seeing an early study take shape",
                "I can finish the analysis section this month", body);
    }

    private JsonNode assist(String token, Map<String, Object> body) throws Exception {
        return read(send(post(PATH), token, body).andExpect(status().isOk()));
    }

    private static List<String> failed(JsonNode answer) {
        List<String> rules = new ArrayList<>();
        answer.get("rules").forEach(rule -> {
            if (!rule.get("passed").asBoolean()) {
                rules.add(rule.get("rule").asString());
            }
        });
        return rules;
    }

    private static List<String> texts(JsonNode array) {
        List<String> out = new ArrayList<>();
        array.forEach(item -> out.add(item.asString()));
        return out;
    }

    private record Plan(long dreamId, long goalId, long stepId, LocalDate stepDate) {
    }

    private Plan plan(String token) throws Exception {
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Career", "priority", "HIGH", "status", "ACTIVE")))
                .get("id").asLong();
        Map<String, Object> dream = new HashMap<>(Map.of("visionAreaId", areaId, "title", "Publish a paper", "whyImportant", "Growth",
                "successDefinition", "Accepted paper", "letterRank", "A", "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE",
                "moonshot", false));
        dream.put("targetDate", TODAY.plusYears(1).toString());
        dream.put("scheduleMode", "BOTTOM_UP");
        long dreamId = read(send(post("/api/dreams"), token, dream).andExpect(status().isCreated())).get("id").asLong();
        long goalId = read(send(post("/api/goals"), token, Map.of("dreamId", dreamId, "title", "Write the concept note", "priority", "HIGH",
                "targetDate", TODAY.plusMonths(3).toString(), "status", "IN_PROGRESS", "scheduleMode", "BOTTOM_UP"))
                .andExpect(status().isCreated())).get("id").asLong();
        LocalDate stepDate = TODAY.plusMonths(1);
        long stepId = read(send(post("/api/steps"), token, Map.of("owner", "Me", "goalId", goalId, "title", "Analyse the survey",
                "sequenceNumber", 1, "complex", true, "priority", "HIGH", "targetDate", stepDate.toString(), "status", "IN_PROGRESS"))
                .andExpect(status().isCreated())).get("id").asLong();
        return new Plan(dreamId, goalId, stepId, stepDate);
    }

    private long task(String token, long stepId, String title, LocalDate due) throws Exception {
        return read(send(post("/api/tasks"), token, Map.of("stepId", stepId, "title", title, "owner", "Me", "dueDate", due.toString(),
                "priority", "HIGH", "status", "IN_PROGRESS", "progressPercent", 10)).andExpect(status().isCreated())).get("id").asLong();
    }

    private long partner(String token, String name, String role, String supportType) throws Exception {
        return read(send(post("/api/partners"), token, Map.of("name", name, "role", role, "email", "secret@example.com",
                "supportType", supportType, "status", "TO_CONTACT")).andExpect(status().isCreated())).get("id").asLong();
    }

    private long helper(String token, Map<String, Object> body) throws Exception {
        return read(send(post("/api/helpers"), token, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private long obstacle(String token, long stepId, long... helpers) throws Exception {
        List<Map<String, Object>> links = new ArrayList<>();
        for (long helper : helpers) {
            links.add(Map.of("helperId", helper, "helpStatus", "TO_ASK"));
        }
        return read(send(post("/api/obstacles"), token, Map.of("title", "Can't analyse the survey data", "obstacleType", "SKILL",
                "severity", "HIGH", "status", "OPEN", "relatedStepId", stepId, "helpers", links)).andExpect(status().isCreated()))
                .get("id").asLong();
    }

    private static <T> ClaudeClient.Structured<T> structured(T value) {
        return new ClaudeClient.Structured<>(value, "claude-opus-5-5", 10, 10, false);
    }

    private String consented(String email) throws Exception {
        String token = register(email);
        send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        return token;
    }

    private String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Get Help Tester", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private static String email(String prefix) {
        return prefix + "-" + System.nanoTime() + "@example.com";
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
