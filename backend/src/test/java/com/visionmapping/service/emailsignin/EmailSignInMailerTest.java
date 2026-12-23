package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

/** V93 (FR-93-07): the mail server check and the test email. */
class EmailSignInMailerTest {

    @SuppressWarnings("unchecked")
    private final ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);
    private final JavaMailSender sender = mock(JavaMailSender.class);
    private final SecurityEventService events = mock(SecurityEventService.class);
    private static final Instant AT = Instant.parse("2026-12-23T08:05:00Z");

    private EmailSignInMailer mailer(String host) {
        EmailSignInMailer mailer = new EmailSignInMailer(provider, events);
        ReflectionTestUtils.setField(mailer, "siteUrl", "https://vms.example/");
        ReflectionTestUtils.setField(mailer, "mailHost", host);
        ReflectionTestUtils.setField(mailer, "from", "no-reply@vms.test");
        when(provider.getIfAvailable()).thenReturn(sender);
        when(provider.getObject()).thenReturn(sender);
        return mailer;
    }

    @Test
    void availableOnlyWithAHostAndASender() {
        assertThat(mailer("").available()).isFalse();
        assertThat(mailer("smtp.example.com").available()).isTrue();
        EmailSignInMailer noSender = mailer("smtp.example.com");
        when(provider.getIfAvailable()).thenReturn(null);
        assertThat(noSender.available()).isFalse();
    }

    @Test
    void theTestEmailGoesToTheAdminInTheirLanguage() {
        mailer("smtp.example.com").sendTest("admin@example.com", false);
        mailer("smtp.example.com").sendTest("admin@example.com", true);
        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender, org.mockito.Mockito.times(2)).send(sent.capture());
        assertThat(sent.getAllValues().get(0).getSubject()).isEqualTo("Vision Map: test email");
        assertThat(sent.getAllValues().get(0).getTo()).containsExactly("admin@example.com");
        assertThat(sent.getAllValues().get(0).getFrom()).isEqualTo("no-reply@vms.test");
        assertThat(sent.getAllValues().get(1).getSubject()).startsWith("Vision Map៖");
    }

    @Test
    void refusesWithoutAMailServer() {
        assertThatThrownBy(() -> mailer("").sendTest("admin@example.com", false)).isInstanceOf(IllegalStateException.class);
    }

    private SimpleMailMessage lastSent() {
        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender, org.mockito.Mockito.atLeastOnce()).send(sent.capture());
        return sent.getValue();
    }

    @Test
    void fr9323TheSignInEmailHasTheLinkTheCodeTheTimeTheDeviceAndTheWarning() {
        mailer("smtp.example.com").sendSignIn(4L, "me@example.com", "secret-part", "12345678", 10, AT,
                "Asia/Phnom_Penh", "Chrome on Windows", false);
        SimpleMailMessage message = lastSent();
        assertThat(message.getSubject()).isEqualTo("Vision Map: your sign-in link and code");
        assertThat(message.getText()).contains("https://vms.example/sign-in/email/link#secret-part", "1234 5678",
                "10 minutes", "23 Dec 2026, 15:05 (Asia/Phnom_Penh)", "Chrome on Windows",
                "Never give this code to anyone, including VMS staff.");
        verify(events).recordFor(4L, SecurityEventType.EMAIL_SIGN_IN_SENT, SecurityOutcome.SUCCESS, "sign-in email");

        mailer("smtp.example.com").sendSignIn(4L, "me@example.com", "secret-part", "12345678", 10, AT, "Not/AZone", "a browser", true);
        assertThat(lastSent().getText()).contains("1234 5678", "(UTC)", "VMS");
    }

    @Test
    void fr9319TheExplanationHasNoLinkOrCode() {
        mailer("smtp.example.com").sendNotAvailable(4L, "me@example.com", false);
        assertThat(lastSent().getText()).contains("Email sign-in is not available for your account.", "authenticator app")
                .doesNotContain("http");
        mailer("smtp.example.com").sendNotAvailable(4L, "me@example.com", true);
        assertThat(lastSent().getSubject()).startsWith("Vision Map៖");
    }

    @Test
    void fr9331TheNewBrowserNoticeOpensThePasswordResetForThisWasNotMe() {
        mailer("smtp.example.com").sendNewBrowser(4L, "me@example.com", AT, null, "Safari on iPhone", false);
        assertThat(lastSent().getText()).contains("Safari on iPhone", "This was not me: https://vms.example/forgot-password");
        mailer("smtp.example.com").sendNewBrowser(4L, "me@example.com", AT, "UTC", "Safari on iPhone", true);
        assertThat(lastSent().getText()).contains("https://vms.example/forgot-password");
    }

    @Test
    void aFailedOrImpossibleSendIsLoggedAndNeverThrown() {
        EmailSignInMailer failing = mailer("smtp.example.com");
        doThrow(new MailSendException("down")).when(sender).send(any(SimpleMailMessage.class));
        failing.sendSignIn(4L, "me@example.com", "secret", "12345678", 10, AT, null, "a browser", false);
        verify(events).recordFor(4L, SecurityEventType.EMAIL_SIGN_IN_MAIL_FAILED, SecurityOutcome.FAILURE, "sign-in email");

        mailer("").sendNewBrowser(5L, "me@example.com", AT, null, "a browser", false);
        verify(events).recordFor(5L, SecurityEventType.EMAIL_SIGN_IN_MAIL_FAILED, SecurityOutcome.FAILURE,
                "new browser notice: no mail server");
        verify(events, never()).recordFor(4L, SecurityEventType.EMAIL_SIGN_IN_SENT, SecurityOutcome.SUCCESS, "sign-in email");
    }
}
