package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.passkey.PasskeyVerifier;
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

/** V91 (BRD 91.0.0) phase 4: signing in with a fingerprint or face device (FR-91-25 to FR-91-31, AC-91-13). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BiometricSignInFlowTests {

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
    void aSavedDeviceSignsInWithoutAnEmailAndTheSameAnswerCannotBeUsedTwice() throws Exception {
        String email = "bio-in-" + UUID.randomUUID() + "@example.com";
        TestAuthenticator device = enrolled(email);

        JsonNode options = read(mockMvc.perform(post("/api/v1/auth/biometric/options")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        assertThat(options.get("allowCredentials")).isEmpty();
        assertThat(options.get("userVerification").asString()).isEqualTo("required");
        Map<String, Object> answer = device.assert_(options.get("challenge").asString());

        JsonNode session = read(verify(answer, true).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(session.get("email").asString()).isEqualTo(email);
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions s join app_users u on u.id = s.user_id "
                + "where u.email = ? and s.sign_in_method = 'BIOMETRIC' and s.passkey_id is not null and s.remember_me",
                Long.class, email)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select sign_count from user_passkeys up join app_users u on u.id = up.user_id "
                + "where u.email = ?", Long.class, email)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select last_used_at is not null from user_passkeys up join app_users u "
                + "on u.id = up.user_id where u.email = ?", Boolean.class, email)).isTrue();
        assertThat(events(email, "BIOMETRIC_SIGN_IN_SUCCEEDED")).isEqualTo(1);

        // The device list marks the device that opened this session.
        mockMvc.perform(get("/api/account/biometric-devices").header("Authorization", "Bearer " + session.get("token").asString()))
                .andExpect(jsonPath("$.devices[0].current").value(true));

        // Replayed: the challenge is used up.
        verify(answer, false).andExpect(status().isGone()).andExpect(jsonPath("$.code").value("BIOMETRIC_ENDED"));
    }

    @Test
    void anUnknownDeviceAWrongSiteOrAnotherAccountIsRefused() throws Exception {
        String email = "bio-in-u-" + UUID.randomUUID() + "@example.com";
        TestAuthenticator device = enrolled(email);

        verify(new TestAuthenticator().assert_(challenge()), false).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_UNKNOWN_DEVICE"))
                .andExpect(jsonPath("$.message").value(
                        "This device is not set up for VMS. Sign in another way, then add it in Settings, Security."));

        device.origin = "https://evil.example";
        verify(device.assert_(challenge()), false).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_INVALID"));
        device.origin = "http://localhost:5173";

        device.userVerified = false;
        verify(device.assert_(challenge()), false).andExpect(status().isBadRequest());
        device.userVerified = true;

        // The device names another account than the one it was saved for.
        device.userHandle = new byte[] {1, 2, 3};
        verify(device.assert_(challenge()), false).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_INVALID"));
        device.userHandle = PasskeyVerifier.decode(jdbc.queryForObject(
                "select passkey_handle from app_users where email = ?", String.class, email));
        verify(device.assert_(challenge()), false).andExpect(status().isOk());

        assertThat(events(email, "BIOMETRIC_SIGN_IN_FAILED")).isEqualTo(3);
        // A failed attempt is not a failed password guess (no lock on the email).
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk());
    }

    @Test
    void aCounterGoingBackwardsIsRefusedLoggedAndEmailed() throws Exception {
        String email = "bio-in-c-" + UUID.randomUUID() + "@example.com";
        TestAuthenticator device = enrolled(email);
        jdbc.update("update user_passkeys set sign_count = 50 where credential_id = ?", device.credentialId());
        verify(device.assert_(challenge()), false).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_SUSPECT"));
        assertThat(events(email, "BIOMETRIC_KEY_SUSPECT")).isEqualTo(1);
    }

    @Test
    void theSwitchesAndABlockedAccountAreCheckedOnlyAfterACorrectSignature() throws Exception {
        String email = "bio-in-s-" + UUID.randomUUID() + "@example.com";
        TestAuthenticator device = enrolled(email);

        // Switch 2 off: this participant may no longer use it (FR-91-14, FR-91-30).
        switches(true, false);
        verify(device.assert_(challenge()), false).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_NOT_ALLOWED"))
                .andExpect(jsonPath("$.message").value("Biometric sign-in is turned off. Use your password or Google."));

        // Turned off between the two steps.
        switches(true, true);
        String challenge = challenge();
        switches(false, false);
        verify(device.assert_(challenge), false).andExpect(status().isForbidden());
        // Switch 1 off: nothing starts.
        mockMvc.perform(post("/api/auth/biometric/options")).andExpect(status().isForbidden());

        switches(true, true);
        jdbc.update("update app_users set status = 'DISABLED' where email = ?", email);
        verify(device.assert_(challenge()), false).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("This account is blocked. Contact your program admin."));
    }

    @Test
    void removingADeviceEndsTheSessionsItOpenedButNotTheCurrentOne() throws Exception {
        String email = "bio-in-r-" + UUID.randomUUID() + "@example.com";
        TestAuthenticator device = enrolled(email);
        JsonNode biometric = read(verify(device.assert_(challenge()), false).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
        String passwordToken = login(email);
        Long id = jdbc.queryForObject("select id from user_passkeys where credential_id = ?", Long.class, device.credentialId());

        mockMvc.perform(delete("/api/account/biometric-devices/" + id).header("Authorization", "Bearer " + passwordToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", biometric.get("refreshToken").asString()))))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/account/biometric-devices").header("Authorization", "Bearer " + passwordToken))
                .andExpect(status().isOk());
    }

    private TestAuthenticator enrolled(String email) throws Exception {
        String token = read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Biometric Sign In", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
        String challenge = read(mockMvc.perform(post("/api/account/biometric-devices/options")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("challenge").asString();
        TestAuthenticator device = new TestAuthenticator();
        mockMvc.perform(post("/api/account/biometric-devices").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Phone", "credential", device.register(challenge)))))
                .andExpect(status().isCreated());
        return device;
    }

    private String login(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private String challenge() throws Exception {
        return read(mockMvc.perform(post("/api/auth/biometric/options")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("challenge").asString();
    }

    private ResultActions verify(Map<String, Object> credential, boolean remember) throws Exception {
        return mockMvc.perform(post("/api/auth/biometric/verify").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("credential", credential, "remember", remember))));
    }

    private long events(String email, String type) {
        return jdbc.queryForObject("select count(*) from security_events e join app_users u on u.id = e.actor_id "
                + "where u.email = ? and e.event_type = ?", Long.class, email, type);
    }

    private void switches(boolean one, boolean two) {
        jdbc.update("update security_settings set biometric_sign_in = ?, biometric_for_users = ? where id = 1", one, two);
    }

    private JsonNode read(String json) {
        return objectMapper.readTree(json);
    }
}
