package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V91 (BRD 91.0.0) phase 2: the two switches through the API, end to end (FR-91-01 to FR-91-12, FR-91-14). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BiometricSwitchesFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String REASON = "Trying biometric sign-in with admins";
    private static final AtomicInteger NEXT_IP = new AtomicInteger();

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    @AfterEach
    void bothOff() {
        jdbc.update("update security_settings set biometric_sign_in = false, biometric_for_users = false where id = 1");
    }

    @Test
    void bothSwitchesStartOffAndTheSignInPageOffersNothingNew() throws Exception {
        bothOff();
        assertThat(jdbc.queryForObject("select count(*) from security_settings where biometric_sign_in or biometric_for_users",
                Long.class)).isZero();
        JsonNode offered = offered();
        assertThat(offered.get("biometric").asString()).isEqualTo("OFF");
        JsonNode view = view(admin());
        assertThat(view.get("biometricSignIn").asBoolean()).isFalse();
        assertThat(view.get("biometricForUsers").asBoolean()).isFalse();
        // The test profile sets the passkey address to localhost.
        assertThat(view.get("biometricAvailable").asBoolean()).isTrue();
        assertThat(view.get("biometric").get("devices").asLong()).isNotNegative();
    }

    @Test
    void anAdminTurnsTheSwitchesOnAndTheSignInPageFollows() throws Exception {
        String admin = admin();
        save(admin, Map.of("biometricSignIn", true)).andExpect(status().isOk());
        assertThat(offered().get("biometric").asString()).isEqualTo("ADMINS");

        save(admin, Map.of("biometricForUsers", true)).andExpect(status().isOk());
        assertThat(offered().get("biometric").asString()).isEqualTo("EVERYONE");

        // A save without the new fields (an older open page) keeps both switches.
        save(admin, Map.of("twoFactorScope", "EVERYONE")).andExpect(status().isOk());
        save(admin, Map.of("twoFactorScope", "PRIVILEGED")).andExpect(status().isOk());
        assertThat(offered().get("biometric").asString()).isEqualTo("EVERYONE");

        assertThat(jdbc.queryForObject("select count(*) from security_events where event_type = 'SECURITY_ACCESS_CHANGED' "
                + "and detail like '%biometric admins only -> everyone%'", Long.class)).isPositive();
    }

    @Test
    void switchOneOffEndsEveryBiometricSessionAndSwitchTwoOffOnlyThoseOfOtherPeople() throws Exception {
        String admin = admin();
        save(admin, Map.of("biometricSignIn", true, "biometricForUsers", true)).andExpect(status().isOk());
        String participantEmail = "bio-p-" + UUID.randomUUID() + "@example.com";
        register(participantEmail);
        String otherAdminEmail = "bio-a-" + UUID.randomUUID() + "@example.com";
        register(otherAdminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", otherAdminEmail);
        long participantSession = biometricSession(participantEmail);
        long adminSession = biometricSession(otherAdminEmail);

        save(admin, Map.of("biometricForUsers", false)).andExpect(status().isOk());
        assertThat(revoked(participantSession)).isTrue();
        assertThat(revoked(adminSession)).isFalse();

        save(admin, Map.of("biometricSignIn", false)).andExpect(status().isOk());
        assertThat(revoked(adminSession)).isTrue();
        // Switch 2 keeps its value while switch 1 is off (FR-91-02).
        assertThat(jdbc.queryForObject("select biometric_for_users from security_settings where id = 1", Boolean.class)).isFalse();
    }

    @Test
    void onlyAdminsChangeTheSwitchesAndAParticipantCannotRead() throws Exception {
        String participant = register("bio-u-" + UUID.randomUUID() + "@example.com");
        save(participant, Map.of("biometricSignIn", true)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/security-access").header("Authorization", "Bearer " + participant))
                .andExpect(status().isForbidden());
        assertThat(offered().get("biometric").asString()).isEqualTo("OFF");
    }

    private long biometricSession(String email) {
        Long userId = jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
        Timestamp now = Timestamp.from(Instant.now());
        jdbc.update("insert into auth_sessions (user_id, refresh_token_hash, remember_me, expires_at, last_used_at, "
                + "sign_in_method, created_at, updated_at) values (?, ?, false, ?, ?, 'BIOMETRIC', ?, ?)", userId,
                UUID.randomUUID().toString().replace("-", ""), Timestamp.from(Instant.now().plus(1, ChronoUnit.HOURS)), now, now, now);
        return jdbc.queryForObject("select max(id) from auth_sessions where user_id = ?", Long.class, userId);
    }

    private boolean revoked(long sessionId) {
        return jdbc.queryForObject("select revoked_at is not null from auth_sessions where id = ?", Boolean.class, sessionId);
    }

    private org.springframework.test.web.servlet.ResultActions save(String token, Map<String, Object> changes) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("passwordSignIn", true, "googleSignIn", true, "reason", REASON));
        body.putAll(changes);
        return mockMvc.perform(put("/api/admin/security-access").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode offered() throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/auth/sign-in-methods")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
    }

    private JsonNode view(String token) throws Exception {
        return objectMapper.readTree(mockMvc.perform(get("/api/admin/security-access").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private String admin() throws Exception {
        String email = "bio-admin-" + UUID.randomUUID() + "@example.com";
        register(email);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", email);
        return login(email);
    }

    private String register(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Biometric Switch", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private String login(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/login")
                        .header("X-Forwarded-For", "10.91." + (NEXT_IP.incrementAndGet() % 250) + ".1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }
}
