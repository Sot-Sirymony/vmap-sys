package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.ai.AiDrafts;
import com.visionmapping.service.ai.ClaudeClient;
import java.util.HashMap;
import java.util.Map;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V136: a saved verse in Khmer, drafted by the assistant and kept by the person. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class VerseKhmerFlowTests {

    private static final String KEY = "sk-ant-api03-test-key-0000000000wxyz";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private ClaudeClient claudeClient;

    private String admin;

    @BeforeEach
    void aiOnWithAKey() throws Exception {
        reset(claudeClient);
        admin = register(email("khmer-admin"));
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email like 'khmer-admin-%'");
        jdbcTemplate.update("update ai_settings set model = 'claude-opus-5-5', plan_model = null, monthly_budget_usd = 20.00, "
                + "daily_message_limit = 50, pages_off = ''");
        send(put("/api/admin/ai-settings/api-key"), admin, Map.of("apiKey", KEY)).andExpect(status().isOk());
        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20))
                .andExpect(status().isOk());
    }

    @Test
    void onlyTheVerseIsSentAndNothingIsSavedUntilKeep() throws Exception {
        String user = consented(email("khmer-keep"));
        JsonNode verse = verse(user, "Trust, do not lean on myself", "For hard days", 3, 5);
        answer(new AiDrafts.VerseKhmerDraft("ចូរទុកចិត្ត", "ពាក្យខ្ញុំ", "ថ្ងៃលំបាក", "", false));

        JsonNode draft = read(assist(user, verse.get("id").asLong(), Map.of("action", "TRANSLATE")).andExpect(status().isOk()));
        assertThat(draft.get("verseText").asString()).isEqualTo("ចូរទុកចិត្ត");
        assertThat(draft.get("source").asString()).isEqualTo(verse.get("source").asString());

        ArgumentCaptor<String> system = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> task = ArgumentCaptor.forClass(String.class);
        verify(claudeClient).structured(anyString(), anyString(), system.capture(), task.capture(), eq(AiDrafts.VerseKhmerDraft.class));
        assertThat(system.getValue()).contains("Trust in the LORD", "Trust, do not lean on myself", "For hard days")
                .doesNotContain("Khmer Tester");
        assertThat(list(user, "").get(0).get("translation").isNull()).isTrue();

        long id = verse.get("id").asLong();
        send(put("/api/verses/" + id + "/translation"), user, Map.of("verseText", "ចូរទុកចិត្ត", "ownWords", "ពាក្យខ្ញុំ",
                "edited", true, "source", draft.get("source").asString())).andExpect(status().isOk());
        JsonNode kept = list(user, "ទុកចិត្ត");
        assertThat(kept).hasSize(1);
        assertThat(kept.get(0).get("ownWords").asString()).isEqualTo("Trust, do not lean on myself");
        assertThat(kept.get(0).get("translation").get("edited").asBoolean()).isTrue();
        assertThat(kept.get(0).get("translation").get("outOfDate").asBoolean()).isFalse();

        // Changing the English marks the translation; removing it keeps the verse.
        send(put("/api/verses/" + id), user, body("Changed words", "For hard days", 3, 5)).andExpect(status().isOk());
        assertThat(list(user, "").get(0).get("translation").get("outOfDate").asBoolean()).isTrue();
        send(delete("/api/verses/" + id + "/translation"), user, Map.of()).andExpect(status().isOk());
        assertThat(list(user, "").get(0).get("translation").isNull()).isTrue();
        assertThat(list(user, "").get(0).get("ownWords").asString()).isEqualTo("Changed words");
    }

    @Test
    void aTypedReferenceGetsNoInventedScriptureAndKhmerWordsAreNotSent() throws Exception {
        String user = consented(email("khmer-typed"));
        long id = verse(user, "ពាក្យរបស់ខ្ញុំ", "Because of work", null, null).get("id").asLong();
        answer(new AiDrafts.VerseKhmerDraft("invented scripture", "invented", "ដោយសារការងារ", "", false));

        JsonNode draft = read(assist(user, id, Map.of("action", "TRANSLATE")).andExpect(status().isOk()));

        assertThat(draft.get("verseText").isNull()).isTrue();
        assertThat(draft.get("ownWords").isNull()).isTrue();
        assertThat(draft.get("whyMatters").asString()).isEqualTo("ដោយសារការងារ");
        assertThat(draft.get("alreadyKhmer").get(0).asString()).isEqualTo("ownWords");

        long khmerOnly = verse(user, "ពាក្យរបស់ខ្ញុំ", null, null, null).get("id").asLong();
        assist(user, khmerOnly, Map.of("action", "TRANSLATE")).andExpect(status().isBadRequest());
    }

    @Test
    void aWordIsExplainedAndAnotherQuestionIsSentToTheAssistant() throws Exception {
        String user = consented(email("khmer-word"));
        long id = verse(user, "Trust", null, 3, 5).get("id").asLong();
        assist(user, id, Map.of("action", "EXPLAIN")).andExpect(status().isBadRequest());

        answer(new AiDrafts.VerseKhmerDraft("", "", "", "មានន័យថាជឿ", false));
        assertThat(read(assist(user, id, Map.of("action", "EXPLAIN", "word", "trust"))).get("explanation").asString())
                .isEqualTo("មានន័យថាជឿ");

        answer(new AiDrafts.VerseKhmerDraft("", "", "", "unrelated", true));
        assertThat(read(assist(user, id, Map.of("action", "EXPLAIN", "word", "stock prices"))).get("explanation").asString())
                .contains("use the Assistant");
    }

    @Test
    void crisisWordsNeverReachClaude() throws Exception {
        String user = consented(email("khmer-crisis"));
        long id = verse(user, "I want to die", null, null, null).get("id").asLong();

        JsonNode reply = read(assist(user, id, Map.of("action", "TRANSLATE")).andExpect(status().isOk()));

        assertThat(reply.get("crisisReply").asString()).contains("You don't have to face this alone");
        verifyNoInteractions(claudeClient);
    }

    @Test
    void anotherPersonNoConsentAndASwitchedOffPageAreRefused() throws Exception {
        String owner = consented(email("khmer-owner"));
        long id = verse(owner, "Trust", null, 3, 5).get("id").asLong();

        assist(consented(email("khmer-other")), id, Map.of("action", "TRANSLATE")).andExpect(status().isNotFound());
        String silent = register(email("khmer-silent"));
        long own = verse(silent, "Trust", null, 3, 5).get("id").asLong();
        assist(silent, own, Map.of("action", "TRANSLATE")).andExpect(status().isBadRequest());

        send(put("/api/admin/ai-settings"), admin, Map.of("enabled", true, "model", "claude-opus-5-5", "monthlyBudgetUsd", 20,
                "pagesOff", java.util.List.of("VERSES"))).andExpect(status().isOk());
        assist(owner, id, Map.of("action", "TRANSLATE")).andExpect(status().isBadRequest());
        verifyNoInteractions(claudeClient);
    }

    private void answer(AiDrafts.VerseKhmerDraft draft) {
        when(claudeClient.structured(anyString(), anyString(), anyString(), anyString(), eq(AiDrafts.VerseKhmerDraft.class)))
                .thenReturn(new ClaudeClient.Structured<>(draft, "claude-opus-5-5", 10, 10, false));
    }

    private ResultActions assist(String token, long id, Map<String, Object> body) throws Exception {
        return send(post("/api/ai/verses/" + id + "/khmer"), token, body);
    }

    private static Map<String, Object> body(String ownWords, String why, Integer chapter, Integer number) {
        Map<String, Object> body = new HashMap<>();
        body.put("reference", chapter == null ? "Psalm 1:1" : "Proverbs " + chapter + ":" + number);
        body.put("ownWords", ownWords);
        body.put("whyMatters", why);
        body.put("chapter", chapter);
        body.put("verseNumber", number);
        return body;
    }

    private JsonNode verse(String token, String ownWords, String why, Integer chapter, Integer number) throws Exception {
        return read(send(post("/api/verses"), token, body(ownWords, why, chapter, number)).andExpect(status().isCreated()));
    }

    private JsonNode list(String token, String q) throws Exception {
        return read(send(get("/api/verses").param("q", q), token, Map.of()));
    }

    private String consented(String email) throws Exception {
        String token = register(email);
        send(put("/api/ai/consent"), token, Map.of("consent", true)).andExpect(status().isOk());
        return token;
    }

    private String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Khmer Tester", "email", email, "password", "Steady-Harbor-Lamp-42"))))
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
