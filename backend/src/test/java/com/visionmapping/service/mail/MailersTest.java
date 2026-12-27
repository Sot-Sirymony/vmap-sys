package com.visionmapping.service.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.enums.ReminderSendState;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.util.ReflectionTestUtils;

/** BRD 12 COV-FR-29: the password reset and reminder mailers, with the mail server mocked. */
@ExtendWith(OutputCaptureExtension.class)
class MailersTest {

    private static final String LINK = "https://vms.example/reset-password?token=secret-token-123";

    private JavaMailSender sender;
    private ObjectProvider<JavaMailSender> provider;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void mockMailServer() {
        sender = mock(JavaMailSender.class);
        provider = mock(ObjectProvider.class);
        when(provider.getIfAvailable()).thenReturn(sender);
    }

    @Nested
    class PasswordReset {

        private PasswordResetMailer mailer(String host, String... profiles) {
            MockEnvironment environment = new MockEnvironment();
            environment.setActiveProfiles(profiles);
            PasswordResetMailer mailer = new PasswordResetMailer(provider, environment);
            ReflectionTestUtils.setField(mailer, "mailHost", host);
            ReflectionTestUtils.setField(mailer, "from", "no-reply@vms.example");
            return mailer;
        }

        @Test
        void emailsTheLinkWithItsExpiryWhenAMailServerIsSet() {
            mailer("smtp.example").sendResetLink("chan@example.com", "Sok Chan", LINK, 30, EmailLanguage.EN);

            ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
            verify(sender).send(sent.capture());
            SimpleMailMessage message = sent.getValue();
            assertThat(message.getTo()).containsExactly("chan@example.com");
            assertThat(message.getFrom()).isEqualTo("no-reply@vms.example");
            assertThat(message.getSubject()).isEqualTo("Reset your Vision Map password");
            assertThat(message.getText()).contains("Hello Sok Chan,").contains(LINK).contains("expires in 30 minutes");
        }

        @Test
        void neverLetsASendFailureEscapeAndNeverLogsTheLink(CapturedOutput output) {
            doThrow(new MailSendException("Connection refused")).when(sender).send(any(SimpleMailMessage.class));

            mailer("smtp.example", "prod").sendResetLink("chan@example.com", "Sok Chan", LINK, 30, EmailLanguage.EN);

            assertThat(output).contains("Could not send the password reset email").doesNotContain("secret-token-123");
        }

        @Test
        void logsTheLinkInsteadOfSendingOnALocalOrTestRun(CapturedOutput output) {
            mailer("", "local").sendResetLink("chan@example.com", "Sok Chan", LINK, 30, EmailLanguage.EN);

            verify(sender, never()).send(any(SimpleMailMessage.class));
            assertThat(output).contains("no email was sent").contains(LINK).doesNotContain("chan@example.com");
        }

        @Test
        void neverLogsTheLinkOutsideLocalAndTest(CapturedOutput output) {
            mailer("", "prod").sendResetLink("chan@example.com", "Sok Chan", LINK, 30, EmailLanguage.EN);

            verify(sender, never()).send(any(SimpleMailMessage.class));
            assertThat(output).contains("was not sent").contains("not logged outside local/test").doesNotContain("secret-token-123");
        }

        @Test
        void fallsBackToTheLogWhenTheMailSenderIsMissing(CapturedOutput output) {
            when(provider.getIfAvailable()).thenReturn(null);

            mailer("smtp.example", "test").sendResetLink("chan@example.com", "Sok Chan", LINK, 30, EmailLanguage.EN);

            assertThat(output).contains("no email was sent");
        }
    }

    /** V114 (FR-114-15, BR-114-5): the same email in the other language, with the same link and time. */
    @Nested
    class Languages {

        private SimpleMailMessage sent() {
            ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
            verify(sender).send(sent.capture());
            return sent.getValue();
        }

        private <T> T ready(T mailer) {
            when(provider.getObject()).thenReturn(sender);
            ReflectionTestUtils.setField(mailer, "mailHost", "smtp.example");
            ReflectionTestUtils.setField(mailer, "from", "no-reply@vms.example");
            return mailer;
        }

        @Test
        void theResetEmailInKhmer() {
            ready(new PasswordResetMailer(provider, new MockEnvironment())).sendResetLink("a@b.co", "Bopha", LINK, 45, EmailLanguage.KM);

            assertThat(sent().getSubject()).contains("ពាក្យសម្ងាត់");
            assertThat(sent().getText()).contains("សួស្តី Bopha", LINK, "45 នាទី").doesNotContain("Hello");
        }

        @Test
        void theInvitationInOneLanguage() {
            ready(new InvitationMailer(provider, new MockEnvironment())).sendInvitation("a@b.co", "Bopha", "Dara", LINK, 7, EmailLanguage.KM);

            assertThat(sent().getSubject()).contains("អញ្ជើញ").doesNotContain("invited");
            assertThat(sent().getText()).contains("សួស្តី Bopha", "Dara", LINK, "7 ថ្ងៃ").doesNotContain("Hello");
        }

        @Test
        void theInvitationInBothLanguages() {
            ready(new InvitationMailer(provider, new MockEnvironment())).sendInvitation("a@b.co", "Bopha", "Dara", LINK, 1, EmailLanguage.BOTH);

            assertThat(sent().getSubject()).contains("invited", "អញ្ជើញ");
            assertThat(sent().getText()).contains("Hello Bopha", "expires in 1 day.", "សួស្តី Bopha").containsSubsequence(LINK, LINK);
        }

        @Test
        void theCodeOfTwoStepSignIn() {
            ready(new StepUpMailer(provider, new MockEnvironment())).sendSignInCode("a@b.co", "123456", 10, true);

            assertThat(sent().getSubject()).contains("លេខកូដ", "123456");
            assertThat(sent().getText()).contains("123456", "10 នាទី").doesNotContain("Hello", "http");
        }

        @Test
        void onlyKnownLanguagesAreRead() {
            assertThat(EmailLanguage.ofAccount(null)).isEqualTo(EmailLanguage.EN);
            assertThat(EmailLanguage.ofAccount("km")).isEqualTo(EmailLanguage.KM);
            assertThat(EmailLanguage.ofInvitation(null)).isEqualTo(EmailLanguage.BOTH);
            assertThat(EmailLanguage.ofInvitation("en")).isEqualTo(EmailLanguage.EN);
        }
    }

    @Nested
    class Reminder {

        private static final ReminderMail MAIL = new ReminderMail("1 due today", "Today: visit five shops.",
                "<p>Today: visit five shops.</p>", "https://vms.example/off");
        private final AtomicReference<ReminderSendState> outcome = new AtomicReference<>();

        private ReminderMailer mailer(String host) {
            ReminderMailer mailer = new ReminderMailer(provider);
            ReflectionTestUtils.setField(mailer, "mailHost", host);
            ReflectionTestUtils.setField(mailer, "from", "reminders@vms.example");
            return mailer;
        }

        @Test
        void sendsTheReminderWhenAMailServerIsSet() throws Exception {
            ReminderMailer mailer = mailer("smtp.example");
            assertThat(mailer.isConfigured()).isTrue();

            when(sender.createMimeMessage()).thenReturn(new MimeMessage((Session) null));

            mailer.send("chan@example.com", MAIL, outcome::set);

            ArgumentCaptor<MimeMessage> sent = ArgumentCaptor.forClass(MimeMessage.class);
            verify(sender).send(sent.capture());
            assertThat(sent.getValue().getSubject()).isEqualTo("1 due today");
            assertThat(sent.getValue().getFrom()[0].toString()).isEqualTo("reminders@vms.example");
            assertThat(sent.getValue().getHeader("List-Unsubscribe")).containsExactly("<https://vms.example/off>");
            assertThat(sent.getValue().getHeader("List-Unsubscribe-Post")).containsExactly("List-Unsubscribe=One-Click");
            assertThat(outcome.get()).isEqualTo(ReminderSendState.SENT);
        }

        @Test
        void logsThatNothingWasSentButNeverTheContent(CapturedOutput output) {
            ReminderMailer mailer = mailer("");
            assertThat(mailer.isConfigured()).isFalse();

            mailer.send("chan@example.com", MAIL, outcome::set);

            verify(sender, never()).send(any(MimeMessage.class));
            assertThat(outcome.get()).isEqualTo(ReminderSendState.SKIPPED);
            assertThat(output).contains("no reminder was emailed").doesNotContain("visit five shops").doesNotContain("chan@example.com");
        }

        @Test
        void saysThatASendFailedSoItCanBeTriedAgain(CapturedOutput output) {
            doThrow(new MailSendException("Connection refused")).when(sender).send(any(MimeMessage.class));
            when(sender.createMimeMessage()).thenReturn(new MimeMessage((Session) null));

            mailer("smtp.example").send("chan@example.com", MAIL, outcome::set);

            assertThat(outcome.get()).isEqualTo(ReminderSendState.FAILED);

            assertThat(output).contains("Could not send the reminder email").doesNotContain("visit five shops");
        }
    }
}
