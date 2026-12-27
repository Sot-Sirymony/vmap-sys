package com.visionmapping.service.mail;

import org.springframework.core.env.Environment;
import java.util.Arrays;
import com.visionmapping.util.LogMasks;
import com.visionmapping.config.AsyncConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/**
 * Delivers a password reset link by email, falling back to the log when no mail
 * server is configured.
 *
 * The branch is made at call time rather than by wiring two beans behind an
 * interface. Spring's mail auto-configuration only creates a JavaMailSender when
 * {@code spring.mail.host} is set, so the alternative was a pair of
 * {@code @ConditionalOnMissingBean} components whose selection depends on bean
 * registration order — a subtle mechanism for a decision that is one boolean.
 * Hence ObjectProvider: it tolerates the sender being absent instead of failing
 * to start.
 *
 * The fallback exists so recovery can be exercised on a laptop with no SMTP
 * server, and so a deployment that has not been given credentials still issues
 * usable tokens rather than failing at startup or silently pretending to send.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PasswordResetMailer {

    private final ObjectProvider<JavaMailSender> mailSender;
    private final Environment environment;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${app.mail.from:no-reply@visionmapping.app}")
    private String from;

    /**
     * Runs off the request thread. Sending is an SMTP round trip, and doing it
     * inline would make /api/auth/forgot-password measurably slower for an
     * address that has an account than for one that does not — a membership
     * oracle that defeats the point of answering 204 either way.
     *
     * Nothing waits on the result, which is why every failure below is handled
     * here rather than thrown: there is no caller left to catch it.
     */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void sendResetLink(String email, String fullName, String resetLink, long ttlMinutes, EmailLanguage language) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (mailHost.isBlank() || sender == null) {
            // WARN, and explicit that nothing was sent: an instance that landed
            // here by accident would otherwise look healthy while every user's
            // reset link went only to the server log.
            // V10 (SEC-09-07): the link is a working credential for the account.
            // It is printed only on a local or test run, where that is how the
            // flow is tried out. Anywhere else it is never written to the log.
            if (linkMayBeLogged()) {
                log.warn("""
                        No SMTP server configured (spring.mail.host is unset) — no email was sent.
                        Password reset link for {}, valid for {} minutes:
                        {}""", LogMasks.email(email), ttlMinutes, resetLink);
            } else {
                log.warn("No SMTP server configured (spring.mail.host is unset): the password reset email for {} "
                        + "was not sent. The link is not logged outside local/test.", LogMasks.email(email));
            }
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(email);
        // V114 (FR-114-15): in the language of the account, saying no more in one than in the other (BR-114-5).
        boolean khmer = language == EmailLanguage.KM;
        message.setSubject(khmer ? "កំណត់ពាក្យសម្ងាត់ Vision Map របស់អ្នកឡើងវិញ" : "Reset your Vision Map password");
        message.setText((khmer ? """
                សួស្តី %s

                យើងបានទទួលសំណើកំណត់ពាក្យសម្ងាត់ឡើងវិញ សម្រាប់គណនី Vision Map របស់អ្នក។
                សូមបើកតំណខាងក្រោម ដើម្បីជ្រើសរើសពាក្យសម្ងាត់ថ្មី៖

                %s

                តំណនេះផុតកំណត់ក្នុងរយៈពេល %d នាទី ហើយប្រើបានតែម្តងប៉ុណ្ណោះ។

                ប្រសិនបើអ្នកមិនបានស្នើសុំទេ អ្នកអាចមិនអើពើអ៊ីមែលនេះបាន។ ពាក្យសម្ងាត់បច្ចុប្បន្នរបស់អ្នកនៅតែដំណើរការ ហើយគ្មានអ្វីត្រូវបានផ្លាស់ប្តូរទេ។
                """ : """
                Hello %s,

                We received a request to reset the password for your Vision Map account.
                Open the link below to choose a new one:

                %s

                This link expires in %d minutes and can only be used once.

                If you did not ask for this you can ignore this email. Your current
                password keeps working and nothing has been changed.
                """).formatted(fullName, resetLink, ttlMinutes));

        try {
            sender.send(message);
        } catch (MailException exception) {
            // Swallowed on purpose. The endpoint answers identically whether or
            // not the address belongs to an account, so letting a send failure
            // become a 500 would turn "this address is registered" into
            // something readable off the status code.
            log.error("Could not send the password reset email to {}", LogMasks.email(email), exception);
        }
    }

    private boolean linkMayBeLogged() {
        return Arrays.stream(environment.getActiveProfiles()).anyMatch(profile -> profile.equals("local") || profile.equals("test"));
    }
}
