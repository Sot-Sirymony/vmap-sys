package com.visionmapping.service.mail;

import com.visionmapping.util.LogMasks;
import com.visionmapping.config.AsyncConfig;
import com.visionmapping.entity.enums.ReminderSendState;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.nio.charset.StandardCharsets;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * FR-77: delivers the daily reminder. With no mail server it logs that nothing
 * was sent, the same way PasswordResetMailer does, but never the content: a
 * user's dreams and tasks do not belong in a server log.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ReminderMailer {

    private final ObjectProvider<JavaMailSender> mailSender;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${app.mail.from:no-reply@visionmapping.app}")
    private String from;

    public boolean isConfigured() {
        return !mailHost.isBlank();
    }

    /** V87 (FR-87-09): tells the caller how it went, so a failed reminder can be tried again. */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void send(String email, ReminderMail mail, Consumer<ReminderSendState> done) {
        done.accept(deliver(email, mail));
    }

    private ReminderSendState deliver(String email, ReminderMail mail) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (!isConfigured() || sender == null) {
            log.warn("No SMTP server configured (spring.mail.host is unset), so no reminder was emailed to {}.", LogMasks.email(email));
            return ReminderSendState.SKIPPED;
        }
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(email);
            helper.setSubject(mail.subject());
            helper.setText(mail.text(), mail.html());
            if (mail.unsubscribeUrl() != null) {
                // FR-87-10: mail programs can show their own unsubscribe button (RFC 8058).
                message.setHeader("List-Unsubscribe", "<" + mail.unsubscribeUrl() + ">");
                message.setHeader("List-Unsubscribe-Post", "List-Unsubscribe=One-Click");
            }
            sender.send(message);
            return ReminderSendState.SENT;
        } catch (MailException | MessagingException exception) {
            log.error("Could not send the reminder email to {}", LogMasks.email(email), exception);
            return ReminderSendState.FAILED;
        }
    }
}
