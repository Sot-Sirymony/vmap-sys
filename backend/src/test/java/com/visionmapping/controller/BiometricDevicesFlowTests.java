package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

/** V91 (BRD 91.0.0) phase 3: adding, naming and removing devices (FR-91-17 to FR-91-22), with the switches. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BiometricDevicesFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String DEVICES = "/api/account/biometric-devices";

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
    void aPersonAddsRenamesAndRemovesADeviceAndOnlyItsPublicKeyIsKept() throws Exception {
        String email = "bio-dev-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        TestAuthenticator device = new TestAuthenticator();

        JsonNode options = options(token).andExpect(status().isOk()).andReturn().getResponse().getContentAsString()
                .transform(this::read);
        assertThat(options.get("rp").get("id").asString()).isEqualTo("localhost");
        assertThat(options.get("attestation").asString()).isEqualTo("none");
        assertThat(options.get("authenticatorSelection").get("userVerification").asString()).isEqualTo("required");
        // The device gets a random handle, never the email or the real id.
        String handle = options.get("user").get("id").asString();
        assertThat(handle).hasSizeGreaterThan(40).doesNotContain(email);
        assertThat(jdbc.queryForObject("select passkey_handle from app_users where email = ?", String.class, email)).isEqualTo(handle);

        JsonNode list = read(add(token, "  My   phone ", device.register(options.get("challenge").asString()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        assertThat(list.get("allowed").asBoolean()).isTrue();
        assertThat(list.get("devices")).hasSize(1);
        JsonNode saved = list.get("devices").get(0);
        assertThat(saved.get("name").asString()).isEqualTo("My phone");
        assertThat(jdbc.queryForObject("select credential_id from user_passkeys where id = ?", String.class,
                saved.get("id").asLong())).isEqualTo(device.credentialId());
        assertThat(jdbc.queryForObject("select count(*) from security_events where event_type = 'BIOMETRIC_DEVICE_ADDED' "
                + "and outcome = 'SUCCESS' and target_id = ?", Long.class, saved.get("id").asLong())).isEqualTo(1);

        mockMvc.perform(patch(DEVICES + "/" + saved.get("id").asLong()).header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Work phone\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.devices[0].name").value("Work phone"));

        // Another person cannot see, rename or remove it.
        String stranger = register("bio-dev-x-" + UUID.randomUUID() + "@example.com");
        mockMvc.perform(delete(DEVICES + "/" + saved.get("id").asLong()).header("Authorization", "Bearer " + stranger))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete(DEVICES + "/" + saved.get("id").asLong()).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.devices").isEmpty());
    }

    @Test
    void aChallengeWorksOnceAndOnlyForThePersonAndSessionItWasMadeFor() throws Exception {
        String token = register("bio-dev-r-" + UUID.randomUUID() + "@example.com");
        String challenge = read(options(token).andReturn().getResponse().getContentAsString()).get("challenge").asString();
        TestAuthenticator device = new TestAuthenticator();
        Map<String, Object> answer = device.register(challenge);

        // A refused answer still uses up the challenge: the same answer, fixed, cannot be tried again.
        TestAuthenticator other = new TestAuthenticator();
        other.userVerified = false;
        add(token, "Phone", other.register(challenge)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_INVALID"));
        add(token, "Phone", answer).andExpect(status().isGone()).andExpect(jsonPath("$.code").value("BIOMETRIC_ENDED"));

        String second = read(options(token).andReturn().getResponse().getContentAsString()).get("challenge").asString();
        String stranger = register("bio-dev-s-" + UUID.randomUUID() + "@example.com");
        add(stranger, "Phone", device.register(second)).andExpect(status().isGone());

        // A challenge lasts 5 minutes.
        String third = challenge(token);
        jdbc.update("update webauthn_challenges set expires_at = ? where challenge_hash = ?",
                java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(1)),
                com.visionmapping.service.passkey.PasskeyChallengeService.hash(
                        com.visionmapping.service.passkey.PasskeyVerifier.decode(third)));
        add(token, "Phone", device.register(third)).andExpect(status().isGone());
        // A challenge VMS never issued.
        add(token, "Phone", device.register("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).andExpect(status().isGone());
        assertThat(jdbc.queryForObject("select count(*) from user_passkeys up join app_users u on u.id = up.user_id "
                + "where u.email like 'bio-dev-r-%' or u.email like 'bio-dev-s-%'", Long.class)).isZero();
    }

    @Test
    void theSameDeviceCannotBeSavedTwiceAndThereIsALimitOfTen() throws Exception {
        String email = "bio-dev-d-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        TestAuthenticator device = new TestAuthenticator();
        add(token, "Phone", device.register(challenge(token))).andExpect(status().isCreated());
        add(token, "Phone again", device.register(challenge(token))).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_CONFLICT"));

        Long userId = jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
        for (int i = 0; i < 9; i++) {
            jdbc.update("insert into user_passkeys (user_id, credential_id, public_key, name, created_at, updated_at) "
                    + "values (?, ?, 'x', 'Old', current_timestamp, current_timestamp)", userId, UUID.randomUUID().toString());
        }
        options(token).andExpect(status().isConflict()).andExpect(jsonPath("$.message").value(
                "You can save up to 10 devices. Remove one first."));
    }

    @Test
    void withTheSwitchesOffNobodyCanAddButDevicesCanStillBeSeenAndRemoved() throws Exception {
        String token = register("bio-dev-o-" + UUID.randomUUID() + "@example.com");
        TestAuthenticator device = new TestAuthenticator();
        add(token, "Phone", device.register(challenge(token))).andExpect(status().isCreated());

        // Switch 2 off: a participant is no longer allowed (FR-91-14) ...
        switches(true, false);
        options(token).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("BIOMETRIC_NOT_ALLOWED"));
        JsonNode list = read(mockMvc.perform(get(DEVICES).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertThat(list.get("allowed").asBoolean()).isFalse();
        assertThat(list.get("devices")).hasSize(1);

        // ... and a switch turned off between the two steps stops the second (FR-91-15).
        switches(true, true);
        String challenge = challenge(token);
        switches(false, true);
        add(token, "Laptop", new TestAuthenticator().register(challenge)).andExpect(status().isForbidden());

        mockMvc.perform(delete(DEVICES + "/" + list.get("devices").get(0).get("id").asLong())
                .header("Authorization", "Bearer " + token)).andExpect(status().isOk());
    }

    @Test
    void namesMustBeOneToSixtyCharacters() throws Exception {
        String token = register("bio-dev-n-" + UUID.randomUUID() + "@example.com");
        add(token, "x".repeat(61), new TestAuthenticator().register(challenge(token))).andExpect(status().isBadRequest());
        add(token, "   ", new TestAuthenticator().register(challenge(token))).andExpect(status().isBadRequest());
    }

    private void switches(boolean one, boolean two) {
        jdbc.update("update security_settings set biometric_sign_in = ?, biometric_for_users = ? where id = 1", one, two);
    }

    private String challenge(String token) throws Exception {
        return read(options(token).andExpect(status().isOk()).andReturn().getResponse().getContentAsString())
                .get("challenge").asString();
    }

    private ResultActions options(String token) throws Exception {
        return mockMvc.perform(post(DEVICES + "/options").header("Authorization", "Bearer " + token));
    }

    private ResultActions add(String token, String name, Map<String, Object> credential) throws Exception {
        return mockMvc.perform(post(DEVICES).header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("name", name, "credential", credential))));
    }

    private String register(String email) throws Exception {
        return read(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Biometric Device", "email", email,
                                "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private JsonNode read(String json) {
        return objectMapper.readTree(json);
    }
}
