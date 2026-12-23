package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.passkey.TestAuthenticator;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V91 (BRD 91.0.0) phase 6: admin help (FR-91-36, FR-91-37, FR-91-39, FR-91-40, BR-91-5). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BiometricAdminFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;

    @BeforeEach
    void bothOn() {
        switches(true, true);
    }

    @AfterEach
    void bothOff() {
        switches(false, false);
    }

    @Test
    void anAdminSeesHowManyDevicesAndRemovesThemAllWithAReason() throws Exception {
        String email = "bio-adm-p-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        enrol(token);
        enrol(token);
        long personId = id(email);
        String admin = admin();

        JsonNode report = read(send(get("/api/admin/two-factor"), admin, null).andExpect(status().isOk()));
        JsonNode row = null;
        for (JsonNode candidate : report) {
            if (candidate.get("userId").asLong() == personId) {
                row = candidate;
            }
        }
        assertThat(row).as("a participant with devices is listed").isNotNull();
        assertThat(row.get("biometricDevices").asLong()).isEqualTo(2);

        // A participant cannot, and a reason is needed.
        send(post("/api/admin/users/" + personId + "/biometric-devices/remove"), token, Map.of("reason", "x"))
                .andExpect(status().isForbidden());
        send(post("/api/admin/users/" + personId + "/biometric-devices/remove"), admin, Map.of("reason", " "))
                .andExpect(status().isBadRequest());

        send(post("/api/admin/users/" + personId + "/biometric-devices/remove"), admin,
                Map.of("reason", "Lost phone; called on the number on file")).andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select count(*) from user_passkeys where user_id = ?", Long.class, personId)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and revoked_at is null",
                Long.class, personId)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from security_events where event_type = 'BIOMETRIC_DEVICE_REMOVED_BY_ADMIN' "
                + "and target_id = ? and detail like '2 device(s): Lost phone%'", Long.class, personId)).isEqualTo(1);

        send(post("/api/admin/users/" + personId + "/biometric-devices/remove"), admin, Map.of("reason", "again"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This person has no fingerprint or face devices."));
    }

    @Test
    void resettingTwoStepSignInAlsoRemovesTheDevices() throws Exception {
        String email = "bio-adm-r-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        enrol(token);
        long personId = id(email);
        jdbc.update("insert into two_factor_settings (user_id, method, enabled_at, created_at, updated_at) "
                + "values (?, 'EMAIL', current_timestamp, current_timestamp, current_timestamp)", personId);
        send(post("/api/admin/users/" + personId + "/two-factor/reset"), admin(), Map.of("reason", "Lost phone"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select count(*) from user_passkeys where user_id = ?", Long.class, personId)).isZero();
    }

    @Test
    void anAdminCannotRemoveTheirOwnDevicesHereAndBlockingStopsBiometricSignIn() throws Exception {
        String adminEmail = "bio-adm-a-" + UUID.randomUUID() + "@example.com";
        register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String admin = login(adminEmail);
        enrol(admin);
        send(post("/api/admin/users/" + id(adminEmail) + "/biometric-devices/remove"), admin, Map.of("reason", "mine"))
                .andExpect(status().isBadRequest());

        // FR-91-40: a blocked account cannot sign in with its device.
        String email = "bio-adm-b-" + UUID.randomUUID() + "@example.com";
        TestAuthenticator device = enrol(register(email));
        jdbc.update("update app_users set status = 'DISABLED' where email = ?", email);
        String challenge = read(mockMvc.perform(post("/api/auth/biometric/options"))).get("challenge").asString();
        mockMvc.perform(post("/api/auth/biometric/verify").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("credential", device.assert_(challenge), "remember", false))))
                .andExpect(status().isForbidden());
    }

    @Test
    void deletingAnAccountDeletesItsDevicesAndAPasswordChangeKeepsThem() throws Exception {
        String email = "bio-adm-d-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        enrol(token);
        long personId = id(email);
        send(post("/api/auth/change-password"), token, Map.of("currentPassword", PASSWORD, "newPassword", "Quiet-River-Stone-77"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("select count(*) from user_passkeys where user_id = ?", Long.class, personId)).isEqualTo(1);

        send(post("/api/account/delete"), token, Map.of("password", "Quiet-River-Stone-77")).andExpect(status().is2xxSuccessful());
        assertThat(jdbc.queryForObject("select count(*) from user_passkeys where user_id = ?", Long.class, personId)).isZero();
    }

    private TestAuthenticator enrol(String token) throws Exception {
        String challenge = read(send(post("/api/account/biometric-devices/options"), token, null).andExpect(status().isOk()))
                .get("challenge").asString();
        TestAuthenticator device = new TestAuthenticator();
        send(post("/api/account/biometric-devices"), token, Map.of("name", "Phone", "credential", device.register(challenge)))
                .andExpect(status().isCreated());
        return device;
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String token,
                               Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    private String admin() throws Exception {
        String email = "bio-adm-" + UUID.randomUUID() + "@example.com";
        register(email);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", email);
        return login(email);
    }

    private long id(String email) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private String register(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Biometric Admin", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated())).get("token").asString();
    }

    private String login(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk())).get("token").asString();
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private void switches(boolean one, boolean two) {
        jdbc.update("update security_settings set biometric_sign_in = ?, biometric_for_users = ? where id = 1", one, two);
    }
}
