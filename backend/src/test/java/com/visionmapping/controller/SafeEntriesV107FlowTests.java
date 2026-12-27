package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.AiSettings;
import com.visionmapping.service.AiSettingsService;
import java.sql.Timestamp;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.mockito.Mockito;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V107 phase 2 (docs/BRD Sprint 2/BRD_VMS_v107.md): archived entries of the four logs and the verses are listed and come
 * back as they were, only for their owner (FR-107-01, FR-107-02), and the privacy line is true (FR-107-08, BR-107-2).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SafeEntriesV107FlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoSpyBean
    private AiSettingsService aiSettings;

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "/api/growth/setbacks | {\"whatHappened\":\"Asked too late\",\"lesson\":\"Ask early\",\"nextTry\":\"Send the outline\",\"status\":\"OPEN\"}",
        "/api/growth/criticism-entries | {\"source\":\"Dara\",\"whatSaid\":\"Too long\",\"usefulPart\":\"Shorter\",\"changePlanned\":\"Cut it\"}",
        "/api/growth/character-entries | {\"quality\":\"Honesty\",\"situation\":\"A mistake\",\"whatIDid\":\"Said so\"}",
        "/api/growth/relationship-entries | {\"person\":\"Dara\",\"whatHappened\":\"We argued\",\"listenedFirst\":true,\"answeredGently\":false,"
                + "\"admittedPart\":true,\"didGood\":false,\"status\":\"OPEN\"}",
        "/api/verses | {\"reference\":\"Proverbs 3:5\",\"ownWords\":\"Trust\",\"whyMatters\":\"Calm\",\"ofTheDay\":true}"})
    void anArchivedEntryComesBackAsItWasAndOnlyForItsOwner(String path, String body) throws Exception {
        String token = user(email("owner"));
        String stranger = user(email("stranger"));
        JsonNode created = read(send(post(path), token, objectMapper.readTree(body)).andExpect(status().isCreated()));
        long id = created.get("id").asLong();
        JsonNode before = read(send(get(path), token, null)).get(0);
        assertThat(before.get("archived").asBoolean()).isFalse();

        send(delete(path + "/" + id), token, null).andExpect(status().isNoContent());
        send(get(path), token, null).andExpect(jsonPath("$.length()").value(0));
        send(get(path + "?includeArchived=true"), token, null)
                .andExpect(jsonPath("$[0].id").value(id)).andExpect(jsonPath("$[0].archived").value(true));

        send(get(path + "?includeArchived=true"), stranger, null).andExpect(jsonPath("$.length()").value(0));
        send(post(path + "/" + id + "/restore"), stranger, null).andExpect(status().isNotFound());
        send(post(path + "/" + id + "/restore"), token, null).andExpect(status().isNoContent());
        assertThat(read(send(get(path), token, null)).get(0)).isEqualTo(before);
        // Twice does no harm.
        send(post(path + "/" + id + "/restore"), token, null).andExpect(status().isNoContent());
    }

    @Test
    void aDayKeepsTheVerseChosenSinceWhenAnOlderOneIsRestored() throws Exception {
        String token = user(email("verse"));
        long first = verse(token, "Proverbs 3:5");
        send(delete("/api/verses/" + first), token, null).andExpect(status().isNoContent());
        long second = verse(token, "Proverbs 4:7");
        send(post("/api/verses/" + first + "/restore"), token, null).andExpect(status().isNoContent());
        for (JsonNode verse : read(send(get("/api/verses"), token, null))) {
            assertThat(verse.get("ofTheDay").asBoolean()).isEqualTo(verse.get("id").asLong() == second);
        }
    }

    @Test
    void thePrivacyLineFollowsTheSettingsOfThePerson() throws Exception {
        String email = email("privacy");
        String token = user(email);
        long id = userId(email);
        privacy(token).andExpect(jsonPath("$.coachName").doesNotExist())
                .andExpect(jsonPath("$.coachReadsJournals").value(false))
                .andExpect(jsonPath("$.dreamCoachReadsJournals").value(false))
                .andExpect(jsonPath("$.assistantReadsReflections").value(false))
                .andExpect(jsonPath("$.reflectionApps.length()").value(0));

        // A coach can read the journals only once they are shared.
        String coachEmail = email("coach");
        user(coachEmail);
        long cohort = cohort(userId(coachEmail));
        jdbc.update("update app_users set cohort_id = ?, share_journals_with_coach = false where id = ?", cohort, id);
        privacy(token).andExpect(jsonPath("$.coachName").value("V107 User")).andExpect(jsonPath("$.coachReadsJournals").value(false));
        jdbc.update("update app_users set share_journals_with_coach = true where id = ?", id);
        privacy(token).andExpect(jsonPath("$.coachReadsJournals").value(true));
        jdbc.update("update cohorts set archived = true where id = ?", cohort);
        privacy(token).andExpect(jsonPath("$.coachName").doesNotExist()).andExpect(jsonPath("$.coachReadsJournals").value(false));

        // The assistant reads them with its permission, and only while AI is on and the person agreed to AI.
        AiSettings on = new AiSettings();
        on.setEnabled(true);
        on.setAssistantToolsOn(true);
        on.setAssistantToolsAudience("EVERYONE");
        on.setDailyMessageLimit(10);
        on.setMonthlyBudgetUsd(java.math.BigDecimal.TEN);
        Mockito.doReturn(on).when(aiSettings).current();
        Mockito.doReturn("key").when(aiSettings).activeApiKey();
        jdbc.update("insert into assistant_permissions (user_id, scopes, updated_at) values (?, 'plan.read reflections criticism', ?)", id, now());
        privacy(token).andExpect(jsonPath("$.assistantReadsReflections").value(false));
        jdbc.update("update app_users set ai_consent_at = ? where id = ?", now(), id);
        privacy(token).andExpect(jsonPath("$.dreamCoachReadsJournals").value(true))
                .andExpect(jsonPath("$.assistantReadsReflections").value(true))
                .andExpect(jsonPath("$.assistantReadsCriticism").value(true));
        jdbc.update("update assistant_permissions set scopes = 'plan.read reflections' where user_id = ?", id);
        privacy(token).andExpect(jsonPath("$.assistantReadsCriticism").value(false));
    }

    private ResultActions privacy(String token) throws Exception {
        return send(get("/api/growth/privacy"), token, null).andExpect(status().isOk());
    }

    private long verse(String token, String reference) throws Exception {
        return read(send(post("/api/verses"), token, Map.of("reference", reference, "ownWords", "Mine", "ofTheDay", true))
                .andExpect(status().isCreated())).get("id").asLong();
    }

    private long cohort(long coachId) {
        String code = "C" + System.nanoTime() % 10_000_000;
        jdbc.update("insert into cohorts (name, coach_id, join_code, archived, created_at, updated_at) values (?, ?, ?, false, ?, ?)",
                "V107 " + code, coachId, code, now(), now());
        return jdbc.queryForObject("select id from cohorts where join_code = ?", Long.class, code);
    }

    private static Timestamp now() {
        return new Timestamp(System.currentTimeMillis());
    }

    private static String email(String prefix) {
        return "v107-" + prefix + "-" + System.nanoTime() + "@example.com";
    }

    private String user(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V107 User", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private long userId(String email) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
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
