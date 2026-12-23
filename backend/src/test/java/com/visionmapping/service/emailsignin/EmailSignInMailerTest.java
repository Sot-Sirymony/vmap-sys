package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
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

    private EmailSignInMailer mailer(String host) {
        EmailSignInMailer mailer = new EmailSignInMailer(provider);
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
}
