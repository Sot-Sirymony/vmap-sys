package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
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

/**
 * V92 (BRD V92.0.0) phase 2: the switches, each person's consent, export and
 * deletion (AC-92-01 to AC-92-06, AC-92-13).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BehaviourCheckFlowTests {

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

    @Test
    void afterTheReleaseBothSwitchesAreOffAndNobodyCanAgree() throws Exception {
        String admin = admin();
        JsonNode view = read(perform(get(ADMIN_PATH), admin, null).andExpect(status().isOk()));
        assertThat(view.get("behaviourCheck").asBoolean()).isFalse();
        assertThat(view.get("forUsers").asBoolean()).isFalse();
        assertThat(view.get("action").asString()).isEqualTo("RECORD");
        assertThat(view.get("whoCanUse").asString()).isEqualTo("NOBODY");
        assertThat(view.get("waitingForTest").asBoolean()).isTrue();

        JsonNode own = read(perform(get(OWN_PATH), admin, null).andExpect(status().isOk()));
        assertThat(own.get("visible").asBoolean()).isFalse();
        assertThat(own.get("collect").asBoolean()).isFalse();
        perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isConflict());
    }

    @Test
    void switchOneLetsAdminsAgreeAndSwitchTwoOpensItToOthers() throws Exception {
        String admin = admin();
        String participant = register("bc-user-" + UUID.randomUUID() + "@example.com");

        JsonNode turnedOn = change(admin, Map.of("behaviourCheck", true), "Trying it with admins first");
        assertThat(turnedOn.get("whoCanUse").asString()).isEqualTo("ADMINS");
        assertThat(jdbc.queryForObject("select count(*) from security_events where event_type = 'SECURITY_ACCESS_CHANGED'"
                + " and detail like '%behaviour check off, other users off, RECORD -> behaviour check on%'", Long.class))
                .isPositive();

        JsonNode agreed = read(perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isOk()));
        assertThat(agreed.get("state").asString()).isEqualTo("LEARNING");
        assertThat(agreed.get("collect").asBoolean()).isTrue();

        // AC-92-02: a participant sees no card and is refused.
        assertThat(read(perform(get(OWN_PATH), participant, null)).get("visible").asBoolean()).isFalse();
        perform(post(OWN_PATH + "/agree"), participant, null).andExpect(status().isConflict());
        perform(get(ADMIN_PATH), participant, null).andExpect(status().isForbidden());

        // AC-92-03: switch 2 shows the card, still off until they agree.
        change(admin, Map.of("forUsers", true), "Opening it to volunteers");
        JsonNode offered = read(perform(get(OWN_PATH), participant, null));
        assertThat(offered.get("visible").asBoolean()).isTrue();
        assertThat(offered.get("state").asString()).isEqualTo("OFF");
        assertThat(offered.get("collect").asBoolean()).isFalse();
        assertThat(read(perform(post(OWN_PATH + "/agree"), participant, null)).get("collect").asBoolean()).isTrue();

        // AC-92-04, AC-92-05: switch 1 off stops it for everyone and switch 2 keeps its value.
        JsonNode off = change(admin, Map.of("behaviourCheck", false), "Stopping the trial now");
        assertThat(off.get("forUsers").asBoolean()).isTrue();
        assertThat(off.get("whoCanUse").asString()).isEqualTo("NOBODY");
        JsonNode stopped = read(perform(get(OWN_PATH), participant, null));
        assertThat(stopped.get("state").asString()).isEqualTo("TURNED_OFF_BY_ADMIN");
        assertThat(stopped.get("collect").asBoolean()).isFalse();
    }

    @Test
    void aSaveNeedsAReasonAChangeAndAnAdmin() throws Exception {
        String admin = admin();
        perform(put(ADMIN_PATH), admin, Map.of("behaviourCheck", true, "reason", "short")).andExpect(status().isBadRequest());
        perform(put(ADMIN_PATH), admin, Map.of("behaviourCheck", false, "reason", "Nothing really changes"))
                .andExpect(status().isBadRequest());
        perform(put(ADMIN_PATH), admin, Map.of("action", "SOMETIMES", "reason", "Not a real choice here"))
                .andExpect(status().isBadRequest());
        String participant = register("bc-nope-" + UUID.randomUUID() + "@example.com");
        perform(put(ADMIN_PATH), participant, Map.of("behaviourCheck", true, "reason", "I am not an admin at all"))
                .andExpect(status().isForbidden());
    }

    @Test
    void pauseRestartAndDeleteAreRecordedAndExportedThenAccountDeletionRemovesEverything() throws Exception {
        String email = "bc-admin-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        change(admin, Map.of("behaviourCheck", true), "Trying it with admins first");
        perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isOk());

        JsonNode paused = read(perform(post(OWN_PATH + "/pause"), admin, null).andExpect(status().isOk()));
        assertThat(paused.get("state").asString()).isEqualTo("PAUSED");
        assertThat(paused.get("collect").asBoolean()).isFalse();
        assertThat(paused.get("pausedUntil").isNull()).isFalse();
        assertThat(read(perform(post(OWN_PATH + "/restart"), admin, null)).get("state").asString()).isEqualTo("LEARNING");
        JsonNode off = read(perform(delete(OWN_PATH), admin, null).andExpect(status().isOk()));
        assertThat(off.get("state").asString()).isEqualTo("OFF");
        perform(post(OWN_PATH + "/pause"), admin, null).andExpect(status().isBadRequest());

        JsonNode export = read(perform(get("/api/account/export"), admin, null).andExpect(status().isOk())).get("behaviourCheck");
        assertThat(export.get("agreed").asBoolean()).isFalse();
        assertThat(export.get("consentHistory")).extracting(event -> event.get("action").asString())
                .containsExactly("GIVEN", "PAUSED", "RESTARTED", "WITHDRAWN");
        assertThat(jdbc.queryForObject("select count(*) from security_events where event_type = 'BEHAVIOUR_CONSENT_WITHDRAWN'",
                Long.class)).isPositive();

        Long userId = userId(email);
        perform(post("/api/account/delete"), admin, Map.of("password", PASSWORD)).andExpect(status().isNoContent());
        for (String table : new String[] {"behaviour_enrolments", "behaviour_consent_events", "behaviour_profiles", "behaviour_blocks"}) {
            assertThat(jdbc.queryForObject("select count(*) from " + table + " where user_id = ?", Long.class, userId))
                    .as(table).isZero();
        }
    }

    // ---------- helpers, shared with the other V92 flow tests ----------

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
