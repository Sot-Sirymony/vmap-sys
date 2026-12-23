package com.visionmapping.service.emailsignin;

import com.visionmapping.util.LogMasks;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * V93 (BRD V93.0.0): the emails of email sign-in, in English or Khmer.
 *
 * <p>Unlike the password reset and "Verify it's you" mailers, nothing is ever
 * written to the log in place of an email, not even on a local or test run:
 * a sign-in link or code opens the account at once (NFR-93-01). Without a mail
 * server, email sign-in cannot be turned on (FR-93-07).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class EmailSignInMailer {

    private final ObjectProvider<JavaMailSender> mailSender;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${app.mail.from:no-reply@visionmapping.app}")
    private String from;

    /** FR-93-07: a mail server is set up, so email sign-in may be turned on. */
    public boolean available() {
        return mailHost != null && !mailHost.isBlank() && mailSender.getIfAvailable() != null;
    }

    /**
     * FR-93-07: "Send me a test email". Sent on the request thread so the Admin
     * sees whether the mail server took it.
     *
     * @throws MailException when the mail server refuses or times out
     */
    public void sendTest(String to, boolean khmer) {
        if (!available()) {
            throw new IllegalStateException("No mail server is set up");
        }
        String subject = khmer ? "Vision Map៖ អ៊ីមែលសាកល្បង" : "Vision Map: test email";
        String body = khmer ? """
                សួស្តី

                នេះជាអ៊ីមែលសាកល្បងពីទំព័រ ការចូលប្រើប្រកបដោយសុវត្ថិភាព។ ប្រសិនបើអ្នកបានទទួលវា ម៉ាស៊ីនអ៊ីមែលដំណើរការ ហើយការចូលតាមអ៊ីមែលអាចបើកបាន។
                """ : """
                Hello,

                This is a test email from the Security access page. If it reached you, the mail server works and
                email sign-in can be turned on.
                """;
        send(to, subject, body);
        log.info("Email sign-in test email handed to the mail server for {}", LogMasks.email(to));
    }

    void send(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mailSender.getObject().send(message);
    }
}
