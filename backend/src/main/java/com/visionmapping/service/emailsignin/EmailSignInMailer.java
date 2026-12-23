package com.visionmapping.service.emailsignin;

import com.visionmapping.config.AsyncConfig;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.util.LogMasks;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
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

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("d MMM yyyy, HH:mm", Locale.ENGLISH);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final SecurityEventService securityEvents;

    /** The site the link opens; the same address as every other link VMS emails. */
    @Value("${app.email-sign-in.site-url:${FRONTEND_URL:http://localhost:5173}}")
    private String siteUrl;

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

    /**
     * FR-93-21, FR-93-23: the sign-in email, sent in the background so the answer takes the same time for every
     * address. The link's secret is after "#", so it never reaches a server log (FR-93-25).
     */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void sendSignIn(Long userId, String to, String linkSecret, String code, long minutes, Instant askedAt,
                           @Nullable String zone, String device, boolean khmer) {
        String link = site() + "/sign-in/email/link#" + linkSecret;
        String when = TIME.format(askedAt.atZone(zone(zone))) + " (" + zone(zone).getId() + ")";
        String spaced = code.substring(0, 4) + " " + code.substring(4);
        String subject = khmer ? "Vision Map៖ តំណ និងលេខកូដចូល" : "Vision Map: your sign-in link and code";
        String body = khmer ? """
                សួស្តី

                ចុចតំណខាងក្រោម ដើម្បីចូល Vision Map៖
                %s

                ឬវាយលេខកូដនេះ នៅក្នុងកម្មវិធីរុករកដែលបានស្នើសុំ៖ %s

                តំណ និងលេខកូដដំណើរការរយៈពេល %d នាទី ហើយប្រើបានតែម្ដង។
                បានស្នើសុំនៅ %s ពី %s។

                ប្រសិនបើអ្នកមិនបានស្នើសុំទេ សូមកុំខ្វល់ពីអ៊ីមែលនេះ។ កុំផ្ដល់លេខកូដនេះទៅនរណាម្នាក់ រួមទាំងបុគ្គលិក VMS ផង។
                """.formatted(link, spaced, minutes, when, device) : """
                Hello,

                Sign in to Vision Map with this link:
                %s

                Or type this code in the browser that asked: %s

                The link and code work for %d minutes, once.
                Asked at %s from %s.

                If you did not ask, ignore this email. Never give this code to anyone, including VMS staff.
                """.formatted(link, spaced, minutes, when, device);
        deliver(userId, to, subject, body, "sign-in email");
    }

    /** FR-93-19: email sign-in is not available for this account; no link or code. */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void sendNotAvailable(Long userId, String to, boolean khmer) {
        String subject = khmer ? "Vision Map៖ ការចូលតាមអ៊ីមែល" : "Vision Map: email sign-in";
        String body = khmer ? """
                សួស្តី

                ការចូលតាមអ៊ីមែលមិនមានសម្រាប់គណនីរបស់អ្នកទេ។ សូមចូលដោយពាក្យសម្ងាត់ ឬ Google។ ដើម្បីប្រើវា សូមរៀបចំកម្មវិធីផ្ទៀងផ្ទាត់ក្នុង ការកំណត់ សុវត្ថិភាព។

                ប្រសិនបើអ្នកមិនបានស្នើសុំទេ សូមកុំខ្វល់ពីអ៊ីមែលនេះ។
                """ : """
                Hello,

                Email sign-in is not available for your account. Sign in with your password or Google.
                To use it, set up an authenticator app in Settings, Security.

                If you did not ask, ignore this email.
                """;
        deliver(userId, to, subject, body, "explanation email");
    }

    /** FR-93-31: a sign-in by email from a browser not seen before; "This was not me" opens the password reset. */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void sendNewBrowser(Long userId, String to, Instant at, @Nullable String zone, String device, boolean khmer) {
        String when = TIME.format(at.atZone(zone(zone))) + " (" + zone(zone).getId() + ")";
        String notMe = site() + "/forgot-password";
        String subject = khmer ? "Vision Map៖ ការចូលតាមអ៊ីមែលពីកម្មវិធីរុករកថ្មី" : "Vision Map: email sign-in from a new browser";
        String body = khmer ? """
                សួស្តី

                មាននរណាម្នាក់បានចូលគណនីរបស់អ្នកតាមអ៊ីមែល នៅ %s ពី %s។

                នេះមិនមែនជាខ្ញុំ៖ %s
                """.formatted(when, device, notMe) : """
                Hello,

                Someone signed in to your account by email at %s from %s.

                This was not me: %s
                """.formatted(when, device, notMe);
        deliver(userId, to, subject, body, "new browser notice");
    }

    /** Never throws: nobody waits on a background email. A failure is in the security log (phase 5 alert). */
    private void deliver(Long userId, String to, String subject, String body, String what) {
        if (!available()) {
            log.warn("No mail server is set up: the email sign-in {} for {} was not sent", what, LogMasks.email(to));
            securityEvents.recordFor(userId, SecurityEventType.EMAIL_SIGN_IN_MAIL_FAILED, SecurityOutcome.FAILURE,
                    what + ": no mail server");
            return;
        }
        try {
            send(to, subject, body);
            if ("sign-in email".equals(what)) {
                securityEvents.recordFor(userId, SecurityEventType.EMAIL_SIGN_IN_SENT, SecurityOutcome.SUCCESS, what);
            }
        } catch (MailException | IllegalStateException exception) {
            // The message may hold the recipient; the link and code are never in it, but log only the masked address.
            log.error("Could not send the email sign-in {} to {}: {}", what, LogMasks.email(to), exception.getClass().getSimpleName());
            securityEvents.recordFor(userId, SecurityEventType.EMAIL_SIGN_IN_MAIL_FAILED, SecurityOutcome.FAILURE, what);
        }
    }

    private String site() {
        return siteUrl.endsWith("/") ? siteUrl.substring(0, siteUrl.length() - 1) : siteUrl;
    }

    private static ZoneId zone(@Nullable String zone) {
        try {
            return zone == null || zone.isBlank() ? ZoneId.of("UTC") : ZoneId.of(zone);
        } catch (java.time.DateTimeException invalid) {
            return ZoneId.of("UTC");
        }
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
