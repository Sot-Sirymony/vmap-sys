package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.entity.AppUser;
import com.visionmapping.exception.EmailSignInGoneException;
import com.visionmapping.repository.AppUserRepository;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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
 * V93 (BRD V93.0.0) phase 4: email sign-in through the API, with its failure paths: expired, reused, replaced, wrong
 * code, too many tries, the other browser, a switch turned off in between, and the limits (FR-93-12 to FR-93-32,
 * NFR-93-01 to NFR-93-04). The mail server is a mock: the test reads the link and code from what would be sent.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class EmailSignInFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String BROWSER = "browser-aaaaaaaaaaaaaaaa";
    private static final String OTHER_BROWSER = "browser-bbbbbbbbbbbbbbbb";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private AppUserRepository users;
    @Autowired private EmailSignInService emailSignIn;
    @Autowired private com.visionmapping.security.audit.SecurityAlertService alerts;
    @Autowired private com.visionmapping.security.audit.SecurityEventService securityEvents;

    @MockitoBean private EmailSignInMailer mailer;

    private String ip;

    @BeforeEach
    void bothSwitchesOn() {
        when(mailer.available()).thenReturn(true);
        jdbc.update("update security_settings set email_sign_in = true, email_for_users = true where id = 1");
        ip = "10.93." + (int) (Math.random() * 250) + "." + (int) (Math.random() * 250);
    }

    @AfterEach
    void restoreDefaults() {
        jdbc.update("update security_settings set email_sign_in = false, email_for_users = false where id = 1");
    }

    @Test
    void theSameAnswerForEveryAddressAndOnlyAnAllowedAccountGetsALink() throws Exception {
        AppUser user = participant(true);
        String unknown = "v93-nobody-" + UUID.randomUUID() + "@example.com";
        String forUser = ask(user.getEmail(), BROWSER).andExpect(status().isAccepted())
                .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
                .andReturn().getResponse().getContentAsString();
        String forNobody = ask(unknown, BROWSER).andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
        assertThat(forNobody).isEqualTo(forUser).contains(EmailSignInService.ON_ITS_WAY);
        verify(mailer, times(1)).sendSignIn(any(), anyString(), anyString(), anyString(), anyLong(), any(), any(), anyString(), anyBoolean());

        assertThat(jdbc.queryForObject("select count(*) from email_sign_in_requests where user_id = ? and link_hash is not null "
                + "and code_hash is not null", Long.class, user.getId())).isEqualTo(1);
        Sent sent = lastSent();
        assertThat(jdbc.queryForObject("select count(*) from email_sign_in_requests where link_hash = ? or code_hash = ?",
                Long.class, sent.link, sent.code)).as("only hashes are stored").isZero();
        assertThat(sent.link).hasSizeGreaterThanOrEqualTo(43);
        assertThat(sent.code).matches("\\d{8}");
    }

    @Test
    void theCodeWorksOnceInTheBrowserThatAsked() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER).andExpect(status().isAccepted());
        Sent sent = lastSent();
        code(user.getEmail(), sent.code, OTHER_BROWSER).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(EmailSignInService.CODE_NOT_RIGHT));
        code(user.getEmail(), sent.code.substring(0, 4) + " " + sent.code.substring(4), BROWSER).andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty()).andExpect(jsonPath("$.email").value(user.getEmail()));
        code(user.getEmail(), sent.code, BROWSER).andExpect(status().isBadRequest());
        // FR-93-24: using the code used the link too.
        link(sent.link, BROWSER, null).andExpect(status().isGone())
                .andExpect(jsonPath("$.message").value(EmailSignInGoneException.LINK_GONE));
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and sign_in_method = 'EMAIL' "
                + "and revoked_at is null", Long.class, user.getId())).isEqualTo(1);
        assertThat(jdbc.queryForList("select event_type from security_events where actor_id = ?", String.class, user.getId()))
                .contains("EMAIL_SIGN_IN_REQUESTED", "EMAIL_SIGN_IN_SUCCEEDED");
    }

    @Test
    void fiveWrongTriesEndTheCode() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER);
        Sent sent = lastSent();
        String wrong = sent.code.equals("00000000") ? "11111111" : "00000000";
        for (int attempt = 0; attempt < EmailSignInService.TRIES_PER_CODE; attempt++) {
            code(user.getEmail(), wrong, BROWSER).andExpect(status().isBadRequest());
        }
        code(user.getEmail(), sent.code, BROWSER).andExpect(status().isBadRequest());
        // The password lock is not touched (NFR-93-04).
        login(user.getEmail()).andExpect(status().isOk());
    }

    @Test
    void anExpiredCodeOrLinkNoLongerWorks() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER);
        Sent sent = lastSent();
        jdbc.update("update email_sign_in_requests set expires_at = ? where user_id = ?",
                java.sql.Timestamp.from(java.time.Instant.now().minusSeconds(1)), user.getId());
        code(user.getEmail(), sent.code, BROWSER).andExpect(status().isBadRequest());
        check(sent.link, BROWSER).andExpect(status().isGone());
        link(sent.link, BROWSER, null).andExpect(status().isGone());
    }

    @Test
    void aNewRequestReplacesTheEarlierOne() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER);
        Sent first = lastSent();
        ask(user.getEmail(), BROWSER);
        Sent second = lastSent();
        link(first.link, BROWSER, null).andExpect(status().isGone());
        code(user.getEmail(), first.code, BROWSER).andExpect(status().isBadRequest());
        link(second.link, BROWSER, null).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void lookingAtTheLinkUsesNothingAndSignInIsInThisBrowser() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER, true, "/dreams");
        Sent sent = lastSent();
        check(sent.link, BROWSER).andExpect(status().isOk()).andExpect(jsonPath("$.sameBrowser").value(true))
                .andExpect(jsonPath("$.rememberMe").value(true)).andExpect(jsonPath("$.returnPath").value("/dreams"))
                .andExpect(jsonPath("$.email").value(org.hamcrest.Matchers.startsWith(user.getEmail().substring(0, 1))));
        check(sent.link, OTHER_BROWSER).andExpect(status().isOk()).andExpect(jsonPath("$.sameBrowser").value(false))
                .andExpect(jsonPath("$.rememberMe").value(false)).andExpect(jsonPath("$.returnPath").value("/"));
        check("not-a-link", BROWSER).andExpect(status().isGone());
        link(sent.link, OTHER_BROWSER, false).andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
        link(sent.link, OTHER_BROWSER, false).andExpect(status().isGone());
        check(sent.link, BROWSER).andExpect(status().isGone());
    }

    @Test
    void fr9314SwitchTwoTurnedOffBetweenTheEmailAndTheLink() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER);
        Sent sent = lastSent();
        jdbc.update("update security_settings set email_for_users = false where id = 1");
        link(sent.link, BROWSER, null).andExpect(status().isGone());
        jdbc.update("update security_settings set email_for_users = true where id = 1");
        ask(user.getEmail(), BROWSER);
        Sent again = lastSent();
        jdbc.update("update app_users set status = 'DISABLED' where id = ?", user.getId());
        code(user.getEmail(), again.code, BROWSER).andExpect(status().isBadRequest());
        assertThat(jdbc.queryForList("select detail from security_events where actor_id = ? and event_type = 'EMAIL_SIGN_IN_REFUSED'",
                String.class, user.getId())).anyMatch(detail -> detail.contains("admins only")).anyMatch(detail -> detail.contains("blocked"));
    }

    @Test
    void switchOneOffAnswersThatTheMethodIsOff() throws Exception {
        jdbc.update("update security_settings set email_sign_in = false where id = 1");
        ask("v93-off-" + UUID.randomUUID() + "@example.com", BROWSER).andExpect(status().isForbidden());
    }

    @Test
    void fr9319PrivilegedWithoutAnAppGetsTheExplanationAndNoLink() throws Exception {
        AppUser admin = participant(true);
        jdbc.update("update app_users set role = 'ADMIN' where id = ?", admin.getId());
        AppUser blocked = participant(true);
        jdbc.update("update app_users set status = 'DISABLED' where id = ?", blocked.getId());
        ask(admin.getEmail(), BROWSER).andExpect(status().isAccepted());
        ask(blocked.getEmail(), BROWSER).andExpect(status().isAccepted());
        verify(mailer).sendNotAvailable(admin.getId(), admin.getEmail(), false);
        verify(mailer, never()).sendNotAvailable(eq(blocked.getId()), anyString(), anyBoolean());
        verify(mailer, never()).sendSignIn(any(), anyString(), anyString(), anyString(), anyLong(), any(), any(), anyString(), anyBoolean());
    }

    @Test
    void nfr9302ThreeEmailsPerAddressIn15Minutes() throws Exception {
        String address = "v93-limit-" + UUID.randomUUID() + "@example.com";
        for (int request = 0; request < 3; request++) {
            ask(address, BROWSER).andExpect(status().isAccepted());
        }
        ask(address, BROWSER).andExpect(status().isTooManyRequests());
    }

    @Test
    void nfr9303TenWrongCodesStopCodesButNotLinks() throws Exception {
        AppUser user = participant(true);
        for (int round = 0; round < 2; round++) {
            ask(user.getEmail(), BROWSER);
            Sent sent = lastSent();
            String wrong = sent.code.equals("00000000") ? "11111111" : "00000000";
            for (int attempt = 0; attempt < EmailSignInService.TRIES_PER_CODE; attempt++) {
                ip = "10.94." + round + "." + attempt;
                code(user.getEmail(), wrong, BROWSER).andExpect(status().isBadRequest());
            }
        }
        ask(user.getEmail(), BROWSER);
        Sent last = lastSent();
        code(user.getEmail(), last.code, BROWSER).andExpect(status().isBadRequest());
        link(last.link, BROWSER, null).andExpect(status().isOk());
    }

    @Test
    void fr9335TheFirstEmailSignInOfAnUnprovenAccountAsksTheOwner() throws Exception {
        AppUser user = participant(false);
        ask(user.getEmail(), BROWSER);
        Sent sent = lastSent();
        link(sent.link, BROWSER, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EMAIL_FIRST_QUESTION"))
                .andExpect(jsonPath("$.token").doesNotExist()).andExpect(jsonPath("$.questionToken").isNotEmpty());
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and sign_in_method = 'EMAIL'",
                Long.class, user.getId())).isZero();
    }

    @Test
    void fr9331ANewBrowserGetsTheOwnerANoticeOnce() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER);
        link(lastSent().link, BROWSER, null).andExpect(status().isOk());
        verify(mailer).sendNewBrowser(eq(user.getId()), eq(user.getEmail()), any(), any(), eq("Chrome on Windows"), anyBoolean());
        ask(user.getEmail(), BROWSER);
        link(lastSent().link, BROWSER, null).andExpect(status().isOk());
        verify(mailer, never()).sendNewBrowser(any(), anyString(), any(), any(), anyString(), anyBoolean());
    }

    @Test
    void aBrowserWithoutAKeyIsAlwaysNewAndOldRequestsAreCleanedUp() throws Exception {
        AppUser user = participant(true);
        ask(user.getEmail(), BROWSER);
        send("/api/auth/email/link", Map.of("link", lastSent().link, "rememberMe", true)).andExpect(status().isOk());
        verify(mailer).sendNewBrowser(eq(user.getId()), eq(user.getEmail()), any(), any(), anyString(), anyBoolean());
        jdbc.update("update email_sign_in_requests set created_at = ? where user_id = ?",
                java.sql.Timestamp.from(java.time.Instant.now().minus(java.time.Duration.ofHours(25))), user.getId());
        assertThat(emailSignIn.deleteOld()).isGreaterThanOrEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from email_sign_in_requests where user_id = ?", Long.class, user.getId())).isZero();
    }

    @Test
    void fr9339OneNetworkAskingForManyAddressesWarnsTheAdmins() throws Exception {
        for (int request = 0; request < 10; request++) {
            ask("v93-many-" + UUID.randomUUID() + "@example.com", BROWSER).andExpect(status().isAccepted());
        }
        assertThat(alerts.recentAlerts()).anyMatch(alert -> alert.contains("Many email sign-in requests from network " + ip));
    }

    @Test
    void fr9339MailFailingFiveTimesWarnsTheAdmins() {
        for (int failure = 0; failure < 5; failure++) {
            securityEvents.recordFor(null, com.visionmapping.security.audit.SecurityEventType.EMAIL_SIGN_IN_MAIL_FAILED,
                    com.visionmapping.security.audit.SecurityOutcome.FAILURE, "sign-in email");
        }
        assertThat(alerts.recentAlerts()).anyMatch(alert -> alert.contains("Sign-in emails failed 5 or more times"));
    }

    // ------------------------------------------------------------------ helpers

    private record Sent(String link, String code) {
    }

    private Sent lastSent() {
        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> code = ArgumentCaptor.forClass(String.class);
        verify(mailer, org.mockito.Mockito.atLeastOnce()).sendSignIn(any(), anyString(), link.capture(), code.capture(),
                anyLong(), any(), any(), anyString(), anyBoolean());
        Sent sent = new Sent(link.getValue(), code.getValue());
        clearInvocations(mailer);
        return sent;
    }

    private ResultActions ask(String email, String browser) throws Exception {
        return ask(email, browser, false, "/");
    }

    private ResultActions ask(String email, String browser, boolean remember, String returnPath) throws Exception {
        return send("/api/auth/email/request", Map.of("email", email, "rememberMe", remember, "returnPath", returnPath,
                "browserId", browser));
    }

    private ResultActions code(String email, String code, String browser) throws Exception {
        return send("/api/auth/email/code", Map.of("email", email, "code", code, "browserId", browser));
    }

    private ResultActions check(String link, String browser) throws Exception {
        return send("/api/auth/email/link/check", Map.of("link", link, "browserId", browser));
    }

    private ResultActions link(String link, String browser, Boolean remember) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("link", link, "browserId", browser));
        if (remember != null) {
            body.put("rememberMe", remember);
        }
        return send("/api/auth/email/link", body);
    }

    private ResultActions login(String email) throws Exception {
        return send("/api/auth/login", Map.of("email", email, "password", PASSWORD));
    }

    private ResultActions send(String path, Map<String, Object> body) throws Exception {
        return mockMvc.perform(post(path).header("X-Forwarded-For", ip).header("User-Agent", "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0")
                .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body)));
    }

    private AppUser participant(boolean proven) throws Exception {
        String email = "v93-email-" + UUID.randomUUID() + "@example.com";
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Email Sign In", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated());
        AppUser user = users.findByEmail(email).orElseThrow();
        if (proven) {
            jdbc.update("update app_users set email_proven_at = current_timestamp where id = ?", user.getId());
        }
        return users.findByEmail(email).orElseThrow();
    }
}
