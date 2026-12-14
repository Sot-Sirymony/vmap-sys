package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.visionmapping.service.ai.AiDrafts;
import com.visionmapping.service.ai.ClaudeClient;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** V56 (FR-56-03, FR-56-04, FR-56-07, FR-56-08, FR-56-11, FR-56-17, Q-56-6, Q-56-8): a dream clear enough to plan. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DreamClarityFlowTests {

    private static final String KEY = "sk-ant-api03-test-key-0000000000wxyz";
    private static final LocalDate TODAY = LocalDate.now();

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
        String admin = register(email("clarity-admin"));
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'clarity-admin-%'");
        jdbcTemplate.update("update ai_settings set model = 'claude-opus-5-5', monthly_budget_usd = 20.00, daily_message_limit = 50");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", KEY)).andExpect(status().isOk());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20))
                .andExpect(status().isOk());
    }

    @Test
    void theClarityCheckIsTheSameOnYourDreamAndInTheRules() throws Exception {
        String user = consented(email("clarity"));
        long dreamId = dream(user, "Get fit", "yes", null, null);

        // AC-56-01: two parts could be clearer, two are missing.
        send(get("/api/dreams/" + dreamId + "/clarity"), user, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.clearCount").value(0))
                .andExpect(jsonPath("$.partCount").value(4))
                .andExpect(jsonPath("$.parts[0].part").value("TITLE"))
                .andExpect(jsonPath("$.parts[0].state").value("COULD_BE_CLEARER"))
                .andExpect(jsonPath("$.parts[1].hint").value("WHY_SHORT"))
                .andExpect(jsonPath("$.parts[2].state").value("MISSING"))
                .andExpect(jsonPath("$.parts[3].state").value("MISSING"))
                .andExpect(jsonPath("$.parts[4].state").value("CLEAR"));

        // AC-56-02: the rule check lists the same parts, as Should.
        send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "REVIEW", "content", Map.of("goals", List.of())))
                .andExpect(status().isOk());
        JsonNode check = read(send(post("/api/ai/plan/dreams/" + dreamId + "/draft-check"), user, null).andExpect(status().isOk()));
        List<String> kinds = new ArrayList<>();
        check.get("issues").forEach(issue -> {
            if ("DREAM".equals(issue.path("itemType").asText()) && "R-02".equals(issue.path("rule").asText())) {
                kinds.add(issue.get("kind").asText());
                assertThat(issue.get("level").asText()).isEqualTo("SHOULD");
            }
        });
        assertThat(kinds).containsExactly("DREAM_VAGUE_TITLE", "DREAM_SHORT_WHY", "DREAM_NO_SUCCESS", "DREAM_NO_DATE");

        // Q-56-6: the Plan checklist's Dream statement row counts the unclear parts as its detail.
        JsonNode status = read(send(get("/api/v1/plan-status/" + dreamId), user, null).andExpect(status().isOk()));
        JsonNode statement = null;
        for (JsonNode stage : status.get("stages")) {
            if ("STATEMENT".equals(stage.get("key").asText())) {
                statement = stage;
            }
        }
        assertThat(statement).isNotNull();
        assertThat(statement.get("numbers").get("unclearParts").asInt()).isEqualTo(4);

        // NFR-56-05: another user's dream is not found.
        String other = consented(email("clarity-other"));
        send(get("/api/dreams/" + dreamId + "/clarity"), other, null).andExpect(status().isNotFound());
    }

    @Test
    void theFirstQuestionIsAboutTheFirstUnclearPartAndItsAnswerCanFillTheTitle() throws Exception {
        String user = consented(email("clarity-ask"));
        long dreamId = dream(user, "Get fit", "My doctor said I need to move more for my heart", "Run 5 km", TODAY.plusMonths(6));
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.ClarifyDraft.class)))
                .thenReturn(new ClaudeClient.Structured<>(new AiDrafts.ClarifyDraft(false, "What exactly do you want to do?", "title"),
                        "claude-opus-5-5", 10, 10, false));

        send(post("/api/ai/plan/dreams/" + dreamId + "/clarify"), user, Map.of("answers", List.of(), "parts", List.of("TITLE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.field").value("TITLE"));
        ArgumentCaptor<String> prompt = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).structured(anyString(), anyString(), anyString(), prompt.capture(), eq(AiDrafts.ClarifyDraft.class));
        assertThat(prompt.getValue()).contains("TITLE (could be clearer)").contains("Ask about the first of them first")
                .doesNotContain("Get fit");

        send(put("/api/ai/plan/dreams/" + dreamId + "/clarified-field"), user, Map.of("field", "TITLE", "value", "Run a 5 km race"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Run a 5 km race"));
        send(get("/api/dreams/" + dreamId + "/clarity"), user, null).andExpect(jsonPath("$.clearCount").value(4));
        send(post("/api/ai/plan/dreams/" + dreamId + "/clarify"), user, Map.of("answers", List.of(), "parts", List.of("NOT_A_PART")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void theRestatementUsesOnlyTheUsersWordsAndNeverAddsANumber() throws Exception {
        String user = consented(email("clarity-restate"));
        long dreamId = dream(user, "Get fit", "For my kids", "Run 5 km", null);
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.DreamRestatement.class)))
                .thenReturn(new ClaudeClient.Structured<>(new AiDrafts.DreamRestatement("Get fit enough to run 5 km, for my kids"),
                        "claude-opus-5-5", 10, 10, false));
        send(post("/api/ai/plan/dreams/" + dreamId + "/restate"), user, Map.of("answers", List.of(qa("When?", "Before summer"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sentence").value("Get fit enough to run 5 km, for my kids"))
                .andExpect(jsonPath("$.rejected").value(false));
        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).structured(anyString(), anyString(), system.capture(), anyString(), eq(AiDrafts.DreamRestatement.class));
        assertThat(system.getValue()).contains("Before summer").contains("For my kids");

        // Q-56-8: a number the user never gave is not shown.
        reset(claudeClient);
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.DreamRestatement.class)))
                .thenReturn(new ClaudeClient.Structured<>(new AiDrafts.DreamRestatement("Run 10 km by 2030"),
                        "claude-opus-5-5", 10, 10, false));
        send(post("/api/ai/plan/dreams/" + dreamId + "/restate"), user, Map.of("answers", List.of()))
                .andExpect(jsonPath("$.sentence").isEmpty())
                .andExpect(jsonPath("$.rejected").value(true));

        String other = consented(email("clarity-restate-other"));
        send(post("/api/ai/plan/dreams/" + dreamId + "/restate"), other, Map.of("answers", List.of())).andExpect(status().isNotFound());
    }

    @Test
    void plannedAnywayIsKeptInTheDraft() throws Exception {
        String user = consented(email("clarity-anyway"));
        long dreamId = dream(user, "Get fit", "yes", null, null);
        send(put("/api/ai/plan/drafts/" + dreamId), user, Map.of("stage", "GOALS",
                "content", Map.of("goals", List.of(), "dreamPlannedAnyway", true))).andExpect(status().isOk());
        send(get("/api/ai/plan/drafts/" + dreamId), user, null)
                .andExpect(jsonPath("$.content.dreamPlannedAnyway").value(true));
    }

    private static Map<String, Object> qa(String question, String answer) {
        return Map.of("question", question, "answer", answer);
    }

    private long dream(String token, String title, String why, String success, LocalDate date) throws Exception {
        long areaId = read(send(post("/api/vision-areas"), token, Map.of("name", "Health", "priority", "HIGH", "status", "ACTIVE")))
                .get("id").asLong();
        Map<String, Object> body = new HashMap<>(Map.of("visionAreaId", areaId, "title", title, "whyImportant", why,
                "letterRank", "A", "dreamType", "LONG_TERM", "priority", "MEDIUM", "status", "ACTIVE", "moonshot", false));
        body.put("scheduleMode", "BOTTOM_UP");
        if (success != null) {
            body.put("successDefinition", success);
        }
        if (date != null) {
            body.put("targetDate", date.toString());
        }
        return read(send(post("/api/dreams"), token, body).andExpect(status().isCreated())).get("id").asLong();
    }

    private String consented(String email) throws Exception {
        String token = register(email);
        send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        return token;
    }

    private String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Clarity Tester", "email", email, "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asText();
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
