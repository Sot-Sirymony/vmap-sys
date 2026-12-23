package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.passkey.TestAuthenticator;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.mail.StepUpMailer;
import com.visionmapping.service.mail.StepUpMailer.Delivery;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V91 (BRD 91.0.0) phase 5: "Verify it's you" with a fingerprint or face device (FR-91-33 to FR-91-35). */
@SpringBootTest(properties = "app.step-up.enabled=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BiometricStepUpFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String DEVICES = "/api/account/biometric-devices";
    private static final String BIOMETRIC = "/api/account/step-up/biometric";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @MockitoBean private StepUpMailer mailer;

    @BeforeEach
    void setUp() {
        reset(mailer);
        when(mailer.delivery()).thenReturn(Delivery.EMAIL);
        switches(true, true);
    }

    @AfterEach
    void bothOff() {
        switches(false, false);
    }

    @Test
    void aSavedDeviceGivesTheSameProofAsACodeUsedOnceForOneAction() throws Exception {
        String email = "bio-up-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        TestAuthenticator device = enrol(token, email, new TestAuthenticator());

        // Adding a second device needs a fresh proof: the first device gives it.
        JsonNode options = read(send(BIOMETRIC + "/options", token, Map.of("action", "BIOMETRIC_SETTINGS")).andExpect(status().isOk()));
        assertThat(options.get("allowCredentials").get(0).get("id").asString()).isEqualTo(device.credentialId());
        JsonNode proof = read(send(BIOMETRIC + "/verify", token, Map.of("action", "BIOMETRIC_SETTINGS",
                "credential", device.assert_(options.get("challenge").asString()))).andExpect(status().isOk()));
        assertThat(proof.get("verified").asBoolean()).isTrue();
        long proofId = proof.get("challengeId").asLong();

        String challenge = read(mockMvc.perform(post(DEVICES + "/options").header("Authorization", "Bearer " + token)
                .header("X-Step-Up", String.valueOf(proofId))).andExpect(status().isOk())).get("challenge").asString();
        addDevice(token, new TestAuthenticator(), challenge).andExpect(status().isCreated());
        // Used once.
        mockMvc.perform(post(DEVICES + "/options").header("Authorization", "Bearer " + token)
                .header("X-Step-Up", String.valueOf(proofId))).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("STEP_UP_REQUIRED"));

        // A settings action opens the 10-minute window, as a code does.
        String exportChallenge = read(send(BIOMETRIC + "/options", token, Map.of("action", "EXPORT_DATA"))).get("challenge").asString();
        JsonNode window = read(send(BIOMETRIC + "/verify", token, Map.of("action", "EXPORT_DATA",
                "credential", device.assert_(exportChallenge))).andExpect(status().isOk()));
        assertThat(window.get("windowUntil").isNull()).isFalse();
    }

    @Test
    void aChallengeForOneActionOrAnotherPersonsDeviceIsRefused() throws Exception {
        String email = "bio-up-x-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        TestAuthenticator device = enrol(token, email, new TestAuthenticator());
        String otherEmail = "bio-up-y-" + UUID.randomUUID() + "@example.com";
        String otherToken = register(otherEmail);
        TestAuthenticator otherDevice = enrol(otherToken, otherEmail, new TestAuthenticator());

        // A challenge made for downloading data does not verify deleting the account.
        String exportChallenge = read(send(BIOMETRIC + "/options", token, Map.of("action", "EXPORT_DATA"))).get("challenge").asString();
        send(BIOMETRIC + "/verify", token, Map.of("action", "DELETE_ACCOUNT", "credential", device.assert_(exportChallenge)))
                .andExpect(status().isGone());

        // Another person's device, even with a correct signature, is not this person's.
        String challenge = read(send(BIOMETRIC + "/options", token, Map.of("action", "EXPORT_DATA"))).get("challenge").asString();
        send(BIOMETRIC + "/verify", token, Map.of("action", "EXPORT_DATA", "credential", otherDevice.assert_(challenge)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("BIOMETRIC_UNKNOWN_DEVICE"));

        // Another person's challenge.
        String theirs = read(send(BIOMETRIC + "/options", otherToken, Map.of("action", "EXPORT_DATA"))).get("challenge").asString();
        send(BIOMETRIC + "/verify", token, Map.of("action", "EXPORT_DATA", "credential", device.assert_(theirs)))
                .andExpect(status().isGone());
    }

    @Test
    void notOfferedForAnAddressCheckWhenTurnedOffOrWithoutADevice() throws Exception {
        String email = "bio-up-n-" + UUID.randomUUID() + "@example.com";
        String token = register(email);
        send(BIOMETRIC + "/options", token, Map.of("action", "EXPORT_DATA")).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("BIOMETRIC_NOT_ALLOWED"));
        TestAuthenticator device = enrol(token, email, new TestAuthenticator());

        // FR-91-35: a finger cannot prove who owns a new mailbox.
        send(BIOMETRIC + "/options", token, Map.of("action", "CONFIRM_REMINDER_EMAIL")).andExpect(status().isForbidden());

        String challenge = read(send(BIOMETRIC + "/options", token, Map.of("action", "EXPORT_DATA"))).get("challenge").asString();
        switches(true, false);
        send(BIOMETRIC + "/verify", token, Map.of("action", "EXPORT_DATA", "credential", device.assert_(challenge)))
                .andExpect(status().isForbidden());
    }

    /** Adds a device with a code, as a person with no device yet does. */
    private TestAuthenticator enrol(String token, String email, TestAuthenticator device) throws Exception {
        long id = read(send("/api/account/step-up", token, Map.of("action", "BIOMETRIC_SETTINGS")).andExpect(status().isCreated()))
                .get("challengeId").asLong();
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(mailer, Mockito.atLeastOnce()).sendCode(eq(email), code.capture(), eq(StepUpAction.BIOMETRIC_SETTINGS), eq(false), eq(10L));
        send("/api/account/step-up/" + id + "/verify", token, Map.of("code", code.getValue())).andExpect(status().isOk());
        String challenge = read(mockMvc.perform(post(DEVICES + "/options").header("Authorization", "Bearer " + token)
                .header("X-Step-Up", String.valueOf(id))).andExpect(status().isOk())).get("challenge").asString();
        addDevice(token, device, challenge).andExpect(status().isCreated());
        return device;
    }

    private ResultActions addDevice(String token, TestAuthenticator device, String challenge) throws Exception {
        return send(DEVICES, token, Map.of("name", "Phone", "credential", device.register(challenge)));
    }

    private ResultActions send(String path, String token, Object body) throws Exception {
        return mockMvc.perform(post(path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private String register(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Step Up", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private void switches(boolean one, boolean two) {
        jdbc.update("update security_settings set biometric_sign_in = ?, biometric_for_users = ? where id = 1", one, two);
    }
}
