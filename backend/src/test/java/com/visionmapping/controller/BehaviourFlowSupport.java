package com.visionmapping.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V92 (BRD V92.0.0): what the behaviour check flow tests share. Switches go back off after every test. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
abstract class BehaviourFlowSupport {

    static final String PASSWORD = "Steady-Harbor-Lamp-42";
    static final String ADMIN_PATH = "/api/v1/admin/security-access/behaviour-check";
    static final String OWN_PATH = "/api/v1/account/behaviour-check";
    private static final AtomicInteger NEXT_IP = new AtomicInteger();

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    JdbcTemplate jdbc;

    @AfterEach
    void switchesBackOff() {
        jdbc.update("update security_settings set behaviour_check = false, behaviour_for_users = false, behaviour_action = 'RECORD'");
        jdbc.update("update auth_sessions set behaviour_check_required_at = null, behaviour_quiet_until = null");
    }

    JsonNode change(String token, Map<String, Object> fields, String reason) throws Exception {
        Map<String, Object> body = new HashMap<>(fields);
        body.put("reason", reason);
        return read(perform(put(ADMIN_PATH), token, body).andExpect(status().isOk()));
    }

    ResultActions perform(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    Long userId(String email) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    String admin() throws Exception {
        return admin("bc-admin-" + UUID.randomUUID() + "@example.com");
    }

    String admin(String email) throws Exception {
        register(email);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", email);
        return login(email);
    }

    String register(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Behaviour Check", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated())).get("token").asString();
    }

    String login(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/login")
                        .header("X-Forwarded-For", "10.92." + (NEXT_IP.incrementAndGet() % 250) + ".1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk())).get("token").asString();
    }

    JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
