package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** The seven small reads of every page in one call. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PageStartFlowTests {

    /** Each part of the answer and the endpoint it stands for. */
    private static final Map<String, String> PARTS = Map.of(
            "appearance", "/preferences/appearance",
            "sidebar", "/nav/preferences",
            "attention", "/nav/attention",
            "growthSettings", "/growth/settings",
            "ai", "/ai/status",
            "twoFactor", "/account/two-factor",
            "behaviourCheck", "/account/behaviour-check");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void everyPartIsTheAnswerOfItsOwnEndpoint() throws Exception {
        String token = register(email());
        everyPartMatches(token);
        mockMvc.perform(put("/api/v1/nav/preferences").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("pinned", List.of("/goals")))))
                .andExpect(status().isOk());
        assertThat(everyPartMatches(token).get("sidebar").get("pinned").toString()).isEqualTo("[\"/goals\"]");
        // Another person gets their own.
        assertThat(everyPartMatches(register(email())).get("sidebar").get("pinned").size()).isZero();
    }

    @Test
    void itNeedsASignIn() throws Exception {
        mockMvc.perform(get("/api/v1/page-start")).andExpect(status().isUnauthorized());
    }

    /** V21 (TF-FR-34): past the set-up date it is refused like any other call, and the part that the set-up needs still answers. */
    @Test
    void itIsRefusedWhileTwoStepSignInMustBeSetUp() throws Exception {
        String email = email();
        String token = register(email);
        jdbc.update("update app_users set role = 'ADMIN', two_factor_due_at = ? where email = ?",
                java.sql.Timestamp.valueOf("2026-01-01 00:00:00"), email);
        mockMvc.perform(get("/api/v1/page-start").header("Authorization", "Bearer " + token)).andExpect(status().isForbidden());
        read("/account/two-factor", token);
    }

    private JsonNode everyPartMatches(String token) throws Exception {
        JsonNode all = read("/page-start", token);
        assertThat(all.size()).isEqualTo(PARTS.size());
        for (Map.Entry<String, String> part : PARTS.entrySet()) {
            assertThat(all.get(part.getKey())).as(part.getKey()).isEqualTo(read(part.getValue(), token));
        }
        return all;
    }

    private JsonNode read(String path, String token) throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/v1" + path).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private static String email() {
        return "page-start-" + System.nanoTime() + "@example.com";
    }

    private String register(String email) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of("fullName", "Page Start", "email", email, "password", "Steady-Harbor-Lamp-42"));
        return objectMapper.readTree(mockMvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn().getResponse().getContentAsString()).get("token").asString();
    }
}
