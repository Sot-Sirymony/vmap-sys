package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.EmailSignInRequest;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.EmailSignInRequestRepository;
import com.visionmapping.service.AuthSessionService;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V93 (BRD V93.0.0) phase 2: the two switches through the API (FR-93-01 to FR-93-11, AC-93-01, AC-93-04, AC-93-05,
 * AC-93-07, AC-93-15). The mail server is a mock; nothing is sent.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EmailSignInSwitchesFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private AppUserRepository users;
    @Autowired private AuthSessionService authSessions;
    @Autowired private EmailSignInRequestRepository requests;

    @MockitoBean private EmailSignInMailer mailer;

    @BeforeEach
    void mailWorks() {
        when(mailer.available()).thenReturn(true);
    }

    @AfterEach
    void restoreDefaults() {
        jdbc.update("update security_settings set password_sign_in = true, google_sign_in = true, two_factor_scope = 'PRIVILEGED', "
                + "email_sign_in = false, email_for_users = false, updated_by_id = null where id = 1");
    }

    @Test
    void bothSwitchesStartOffAndSignInLooksAsBefore() throws Exception {
        mockMvc.perform(get("/api/auth/sign-in-methods")).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("OFF")).andExpect(jsonPath("$.password").value(true));
        JsonNode view = read(mockMvc.perform(get("/api/admin/security-access").header("Authorization", "Bearer " + adminToken())));
        assertThat(view.get("emailSignIn").asBoolean()).isFalse();
        assertThat(view.get("emailForUsers").asBoolean()).isFalse();
        assertThat(view.get("emailAvailable").asBoolean()).isTrue();
        assertThat(view.get("email").get("cannotUse").asLong()).isGreaterThanOrEqualTo(0);
    }

    @Test
    void withoutAMailServerSwitchOneCannotBeTurnedOn() throws Exception {
        when(mailer.available()).thenReturn(false);
        update(adminToken(), Map.of("emailSignIn", true)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email is not set up on this server, so email sign-in cannot be turned on."));
        assertThat(jdbc.queryForObject("select email_sign_in from security_settings where id = 1", Boolean.class)).isFalse();
    }

    @Test
    void aSaveNeedsAReason() throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("passwordSignIn", true, "googleSignIn", true, "emailSignIn", true));
        mockMvc.perform(put("/api/admin/security-access").header("Authorization", "Bearer " + adminToken())
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void turningTheSwitchesOffCancelsLinksAndEndsEmailSessionsButNotTheChangingOne() throws Exception {
        AppUser acting = admin();
        String actingToken = authSessions.open(acting, true, SignInOrigin.EMAIL).accessToken();
        AppUser otherAdmin = admin();
        AppUser participant = participant();

        update(actingToken, Map.of("emailSignIn", true)).andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/sign-in-methods")).andExpect(jsonPath("$.email").value("ADMINS"));
        update(actingToken, Map.of("emailForUsers", true)).andExpect(status().isOk())
                .andExpect(jsonPath("$.emailSignIn").value(true)).andExpect(jsonPath("$.emailForUsers").value(true));
        mockMvc.perform(get("/api/auth/sign-in-methods")).andExpect(jsonPath("$.email").value("EVERYONE"));

        Long participantSession = authSessions.open(participant, true, SignInOrigin.EMAIL).user().getId();
        authSessions.open(otherAdmin, true, SignInOrigin.EMAIL);
        Long participantRequest = openRequest(participant).getId();
        Long adminRequest = openRequest(otherAdmin).getId();
        assertThat(participantSession).isEqualTo(participant.getId());

        // Switch 2 off: only people who are not Admins lose their email sessions and links.
        update(actingToken, Map.of("emailForUsers", false)).andExpect(status().isOk());
        assertThat(openEmailSessions(participant)).isZero();
        assertThat(openEmailSessions(otherAdmin)).isEqualTo(1);
        assertThat(requests.findById(participantRequest).orElseThrow().getCancelledAt()).isNotNull();
        assertThat(requests.findById(adminRequest).orElseThrow().getCancelledAt()).isNull();

        // Switch 1 off: everyone, Admins included, except the session making the change; switch 2 keeps its value.
        update(actingToken, Map.of("emailForUsers", true)).andExpect(status().isOk());
        update(actingToken, Map.of("emailSignIn", false)).andExpect(status().isOk())
                .andExpect(jsonPath("$.emailSignIn").value(false)).andExpect(jsonPath("$.emailForUsers").value(true));
        assertThat(openEmailSessions(otherAdmin)).isZero();
        assertThat(openEmailSessions(acting)).isEqualTo(1);
        assertThat(requests.findById(adminRequest).orElseThrow().getCancelledAt()).isNotNull();
        mockMvc.perform(get("/api/auth/sign-in-methods")).andExpect(jsonPath("$.email").value("OFF"));

        assertThat(jdbc.queryForObject("select detail from security_events where event_type = 'SECURITY_ACCESS_CHANGED' "
                + "order by id desc limit 1", String.class))
                .contains("email sign-in on for everyone -> email sign-in off (other users on)", "reason: Trying email sign-in");
    }

    @Test
    void theTestEmailGoesToTheAdmin() throws Exception {
        mockMvc.perform(post("/api/admin/security-access/test-email").header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.sent").value(true));
        verify(mailer).sendTest(org.mockito.ArgumentMatchers.startsWith("v93-admin-"), org.mockito.ArgumentMatchers.eq(false));
        String participant = authSessions.open(participant(), true, SignInOrigin.PASSWORD).accessToken();
        mockMvc.perform(post("/api/admin/security-access/test-email").header("Authorization", "Bearer " + participant))
                .andExpect(status().isForbidden());
    }

    private EmailSignInRequest openRequest(AppUser user) {
        Instant now = Instant.now().truncatedTo(ChronoUnit.MILLIS);
        return requests.save(EmailSignInRequest.builder().user(user).linkHash(UUID.randomUUID().toString())
                .codeHash("code").browserHash("browser").returnPath("/").expiresAt(now.plusSeconds(600)).createdAt(now).build());
    }

    private long openEmailSessions(AppUser user) {
        return jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and sign_in_method = 'EMAIL' "
                + "and revoked_at is null", Long.class, user.getId());
    }

    private ResultActions update(String token, Map<String, Object> email) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("passwordSignIn", true, "googleSignIn", true,
                "reason", "Trying email sign-in first"));
        body.putAll(email);
        return mockMvc.perform(put("/api/admin/security-access").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private String adminToken() throws Exception {
        return authSessions.open(admin(), true, SignInOrigin.PASSWORD).accessToken();
    }

    private AppUser admin() throws Exception {
        AppUser user = participant("v93-admin-");
        jdbc.update("update app_users set role = 'ADMIN' where id = ?", user.getId());
        return users.findById(user.getId()).orElseThrow();
    }

    private AppUser participant() throws Exception {
        return participant("v93-user-");
    }

    private AppUser participant(String prefix) throws Exception {
        String email = prefix + UUID.randomUUID() + "@example.com";
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Email Switch", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated());
        return users.findByEmail(email).orElseThrow();
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }
}
