package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.dto.response.EmailFirstQuestionResponse;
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
import tools.jackson.databind.ObjectMapper;

/**
 * V93 (BRD V93.0.0) phase 3: the address check through the API (FR-93-33 to FR-93-37, AC-93-12, AC-93-13). The
 * request a link or code would have used is made here; phase 4 makes it from a real email.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EmailFirstQuestionFlowTests {

    private static final String STRANGERS_PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String OWNERS_PASSWORD = "Quiet-River-Stone-77";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private AppUserRepository users;
    @Autowired private AuthSessionService authSessions;
    @Autowired private EmailSignInRequestRepository requests;
    @Autowired private EmailFirstQuestionService firstQuestion;

    @MockitoBean private EmailSignInMailer mailer;

    @BeforeEach
    void emailSignInOnForEveryone() {
        when(mailer.available()).thenReturn(true);
        jdbc.update("update security_settings set email_sign_in = true, email_for_users = true where id = 1");
    }

    @AfterEach
    void restoreDefaults() {
        jdbc.update("update security_settings set email_sign_in = false, email_for_users = false where id = 1");
    }

    @Test
    void noRemoveItEndsTheStrangersPasswordAndSessions() throws Exception {
        AppUser user = register();
        authSessions.open(user, true, SignInOrigin.PASSWORD);
        String token = ask(user);

        answer(token, false, null).andExpect(status().isBadRequest());
        answer(token, false, OWNERS_PASSWORD).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());

        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and revoked_at is null "
                + "and sign_in_method = 'PASSWORD'", Long.class, user.getId())).isZero();
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and revoked_at is null "
                + "and sign_in_method = 'EMAIL'", Long.class, user.getId())).isEqualTo(1);
        assertThat(users.findById(user.getId()).orElseThrow().getEmailProvenAt()).isNotNull();
        login(user.getEmail(), STRANGERS_PASSWORD).andExpect(status().isUnauthorized());
        login(user.getEmail(), OWNERS_PASSWORD).andExpect(status().isOk());
        assertThat(jdbc.queryForList("select event_type from security_events where actor_id = ?", String.class, user.getId()))
                .contains("PASSWORD_REMOVED_BY_OWNER", "EMAIL_ADDRESS_PROVEN", "EMAIL_SIGN_IN_SUCCEEDED");
        answer(token, true, null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(EmailFirstQuestionService.GONE));
    }

    @Test
    void yesKeepItOpensTheAccountAndProvesTheAddress() throws Exception {
        AppUser user = register();
        answer(ask(user), true, null).andExpect(status().isOk()).andExpect(jsonPath("$.email").value(user.getEmail()));
        assertThat(users.findById(user.getId()).orElseThrow().getEmailProvenAt()).isNotNull();
        login(user.getEmail(), STRANGERS_PASSWORD).andExpect(status().isOk());
    }

    @Test
    void fr9314SwitchedOffBetweenTheEmailAndTheAnswer() throws Exception {
        AppUser user = register();
        String token = ask(user);
        jdbc.update("update security_settings set email_for_users = false where id = 1");
        answer(token, true, null).andExpect(status().isBadRequest());
        assertThat(users.findById(user.getId()).orElseThrow().getEmailProvenAt()).isNull();
    }

    private String ask(AppUser user) {
        Instant now = Instant.now().truncatedTo(ChronoUnit.MILLIS);
        EmailSignInRequest request = requests.save(EmailSignInRequest.builder().user(user)
                .linkHash(UUID.randomUUID().toString()).codeHash("code").browserHash("browser").returnPath("/")
                .expiresAt(now.plusSeconds(600)).usedAt(now).createdAt(now).build());
        EmailFirstQuestionResponse question = firstQuestion.ask(request);
        return question.questionToken();
    }

    private ResultActions answer(String token, boolean keep, String newPassword) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("questionToken", token, "keepPassword", keep));
        if (newPassword != null) {
            body.put("newPassword", newPassword);
        }
        return mockMvc.perform(post("/api/auth/email/first-answer").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))));
    }

    private AppUser register() throws Exception {
        String email = "v93-first-" + UUID.randomUUID() + "@example.com";
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "First Email", "email", email,
                                "password", STRANGERS_PASSWORD))))
                .andExpect(status().isCreated());
        return users.findByEmail(email).orElseThrow();
    }
}
