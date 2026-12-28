package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.PasswordResetToken;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.PasswordResetTokenRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.ObjectMapper;

/** V114 (FR-114-20, FR-114-21, NFR-114-02): what a reset link says before a password is typed, and what it never says. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ResetLinkV114FlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String CHECK = "/api/auth/reset-password/check";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private AppUserRepository users;
    @Autowired
    private PasswordResetTokenRepository tokens;

    private String email;

    @BeforeEach
    void anAccount() throws Exception {
        email = "v114-reset-" + System.nanoTime() + "@example.com";
        send("/api/auth/register", "10.114.1.1", Map.of("fullName", "Bopha", "email", email, "password", PASSWORD))
                .andExpect(status().isCreated());
    }

    @Test
    void aWorkingLinkSaysSoAndStillWorksAfterwards() throws Exception {
        String token = link("works", Instant.now().plusSeconds(600), null);
        for (int i = 0; i < 2; i++) {
            assertThat(check(token, "10.114.1.2")).isEqualTo("{\"works\":true}");
        }
        Map<String, String> reset = Map.of("token", token, "newPassword", "Quiet-River-Stone-77");
        send("/api/auth/reset-password", "10.114.1.2", reset).andExpect(status().isNoContent());
        assertThat(check(token, "10.114.1.2")).isEqualTo("{\"works\":false}");
    }

    @Test
    void aUsedAnExpiredAndAnUnknownLinkGetTheSameAnswer() throws Exception {
        String used = link("used", Instant.now().plusSeconds(600), Instant.now());
        String expired = link("expired", Instant.now().minusSeconds(1), null);
        for (String token : new String[] {used, expired, "made-up-token"}) {
            assertThat(check(token, "10.114.1.3")).isEqualTo("{\"works\":false}");
        }
        send(CHECK, "10.114.1.3", Map.of("token", " ")).andExpect(status().isBadRequest());
    }

    @Test
    void oneNetworkOpensTwentyLinksInAQuarterOfAnHour() throws Exception {
        for (int i = 0; i < 20; i++) {
            check("made-up-token", "10.114.1.4");
        }
        send(CHECK, "10.114.1.4", Map.of("token", "made-up-token")).andExpect(status().isTooManyRequests());
    }

    @Test
    void askingForALinkAnswersTheSameForAnAddressWithAndWithoutAnAccount() throws Exception {
        for (String language : new String[] {"en", "km"}) {
            MockHttpServletResponse known = ask(email, language);
            MockHttpServletResponse unknown = ask("nobody-" + System.nanoTime() + "@example.com", language);
            assertThat(known.getStatus()).isEqualTo(204).isEqualTo(unknown.getStatus());
            assertThat(known.getContentAsString()).isEmpty();
            assertThat(unknown.getContentAsString()).isEmpty();
            assertThat(known.getHeaderNames()).containsExactlyInAnyOrderElementsOf(unknown.getHeaderNames());
        }
    }

    @Test
    void theSignInPagesKnowHowLongALinkWorks() throws Exception {
        mockMvc.perform(get("/api/auth/sign-in-methods")).andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordResetMinutes").value(30));
    }

    private MockHttpServletResponse ask(String address, String language) throws Exception {
        return mockMvc.perform(post("/api/auth/forgot-password").with(from("10.114.1.5")).header("Accept-Language", language)
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of("email", address))))
                .andReturn().getResponse();
    }

    private String link(String name, Instant expiresAt, Instant usedAt) throws Exception {
        String token = name + "-" + System.nanoTime();
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        tokens.save(PasswordResetToken.builder().user(users.findByEmail(email).orElseThrow())
                .tokenHash(HexFormat.of().formatHex(hash)).expiresAt(expiresAt).usedAt(usedAt).build());
        return token;
    }

    private String check(String token, String ip) throws Exception {
        return send(CHECK, ip, Map.of("token", token)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private ResultActions send(String path, String ip, Map<String, ?> body) throws Exception {
        return mockMvc.perform(post(path).with(from(ip)).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private static RequestPostProcessor from(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }
}
