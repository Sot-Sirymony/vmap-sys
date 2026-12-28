package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.EmailFirstAnswerRequest;
import com.visionmapping.dto.response.AuthResponse;
import com.visionmapping.dto.response.EmailFirstQuestionResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.EmailSignInRequest;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.EmailSignInRequestRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.support.PasswordPolicy;
import com.visionmapping.service.twofactor.TrustedDeviceService;
import com.visionmapping.service.twofactor.TwoFactorCodes;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

/** V93 (FR-93-35 to FR-93-37): the owner's question about a password they may not have created. */
class EmailFirstQuestionServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");

    private final EmailSignInRequestRepository requests = mock(EmailSignInRequestRepository.class);
    private final AppUserRepository users = mock(AppUserRepository.class);
    private final EmailSignInRules rules = mock(EmailSignInRules.class);
    private final AddressProofService addressProof = mock(AddressProofService.class);
    private final PasswordPolicy passwordPolicy = mock(PasswordPolicy.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);
    private final AuthSessionService sessions = mock(AuthSessionService.class);
    private final TrustedDeviceService trustedDevices = mock(TrustedDeviceService.class);
    private final EmailSignInCompletion completion = mock(EmailSignInCompletion.class);
    private final SecurityEventService events = mock(SecurityEventService.class);
    private final EmailFirstQuestionService service = new EmailFirstQuestionService(requests, users, rules, addressProof,
            passwordPolicy, encoder, sessions, trustedDevices, completion, events, Clock.fixed(NOW, ZoneOffset.UTC));

    private final AppUser user = AppUser.builder().id(4L).email("owner@example.com").fullName("Owner").build();
    private final AuthResponse session = new AuthResponse("t", "Bearer", 4L, "Owner", "owner@example.com", "USER",
            java.util.List.of(), null, "r", 900, null, null, null, null);
    private EmailSignInRequest request;
    private String token;

    @BeforeEach
    void asked() {
        request = EmailSignInRequest.builder().id(9L).user(user).rememberMe(true).returnPath("/dreams")
                .expiresAt(NOW.plusSeconds(60)).usedAt(NOW).createdAt(NOW).build();
        EmailFirstQuestionResponse question = service.ask(request);
        token = question.questionToken();
        assertThat(question.status()).isEqualTo("EMAIL_FIRST_QUESTION");
        assertThat(question.email()).isEqualTo("o****@e******.com");
        assertThat(question.expiresAt()).isEqualTo(NOW.plus(EmailFirstQuestionService.QUESTION_LIFE));
        assertThat(question.rememberMe()).isTrue();
        assertThat(question.returnPath()).isEqualTo("/dreams");
        assertThat(request.getQuestionHash()).as("stored only as a hash").isEqualTo(TwoFactorCodes.sha256(token)).isNotEqualTo(token);
        when(requests.findByQuestionHash(TwoFactorCodes.sha256(token))).thenReturn(Optional.of(request));
        when(users.findById(4L)).thenReturn(Optional.of(user));
        when(rules.allowed(user)).thenReturn(true);
        when(completion.complete(eq(user), eq(true), eq("/dreams"), any(), anyString())).thenReturn(session);
    }

    @Test
    void yesKeepItProvesTheAddressAndOpensTheAccount() {
        assertThat(service.answer(new EmailFirstAnswerRequest(token, true, null, "device"))).isSameAs(session);
        verify(addressProof).proven(user, AddressProofService.Proof.EMAIL_SIGN_IN, "owner kept the password");
        verify(completion).complete(user, true, "/dreams", "device", "first email sign-in");
        verify(sessions, never()).endAllSessions(any(), anyString());
        assertThat(request.getAnsweredAt()).isEqualTo(NOW);
    }

    @Test
    void noRemoveItReplacesThePasswordAndEndsEverythingElse() {
        when(encoder.encode("A new strong pass 1")).thenReturn("hash");
        when(sessions.endAllSessions(4L, EmailFirstQuestionService.SESSIONS_ENDED_REASON)).thenReturn(2);
        assertThat(service.answer(new EmailFirstAnswerRequest(token, false, "A new strong pass 1", null))).isSameAs(session);
        assertThat(user.getPasswordHash()).isEqualTo("hash");
        verify(addressProof).proven(user, AddressProofService.Proof.EMAIL_SIGN_IN, "owner removed the password");
        verify(trustedDevices).removeAll(4L, EmailFirstQuestionService.SESSIONS_ENDED_REASON);
        verify(events).recordFor(eq(4L), eq(SecurityEventType.PASSWORD_REMOVED_BY_OWNER), eq(SecurityOutcome.SUCCESS),
                contains("2 sessions ended"));
    }

    @Test
    void noRemoveItNeedsAGoodNewPasswordAndLetsThePersonTryAgain() {
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest(token, false, " ", null)))
                .hasMessage(EmailFirstQuestionService.NEW_PASSWORD_NEEDED);
        doThrow(new BusinessRuleException("Too short")).when(passwordPolicy).check("short", "owner@example.com");
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest(token, false, "short", null))).hasMessage("Too short");
        assertThat(request.getAnsweredAt()).as("the question stays open").isNull();
        verify(sessions, never()).endAllSessions(any(), anyString());
    }

    @Test
    void anAnsweredExpiredOrUnknownQuestionIsGone() {
        service.answer(new EmailFirstAnswerRequest(token, true, null, null));
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest(token, true, null, null)))
                .as("used once").hasMessage(EmailFirstQuestionService.GONE);

        request.setAnsweredAt(null);
        request.setQuestionExpiresAt(NOW);
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest(token, true, null, null)))
                .as("expired").hasMessage(EmailFirstQuestionService.GONE);
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest("someone-elses", true, null, null)))
                .hasMessage(EmailFirstQuestionService.GONE);
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest("x".repeat(101), true, null, null)))
                .hasMessage(EmailFirstQuestionService.GONE);
    }

    @Test
    void fr9314TheRulesAreCheckedAgainBeforeTheAccountOpens() {
        when(rules.allowed(user)).thenReturn(false);
        when(rules.refusal(user)).thenReturn(Optional.of(EmailSignInRules.Refusal.BLOCKED));
        assertThatThrownBy(() -> service.answer(new EmailFirstAnswerRequest(token, true, null, null)))
                .hasMessage(EmailFirstQuestionService.GONE);
        assertThat(request.getAnsweredAt()).isEqualTo(NOW);
        verify(events).recordFor(eq(4L), eq(SecurityEventType.EMAIL_SIGN_IN_REFUSED), eq(SecurityOutcome.DENIED), anyString());
        verify(completion, never()).complete(any(), any(Boolean.class), any(), any(), any());
    }
}
