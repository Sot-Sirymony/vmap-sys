package com.visionmapping.service.notice;

import com.visionmapping.config.AsyncConfig;
import com.visionmapping.util.LogMasks;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * V20 (SV-FR-28 to SV-FR-31): the notice after a protected change. Sent only
 * after the change is committed (never for a change that failed), off the
 * request thread, with no code and no link. Without a mail server nothing is
 * sent. In the language of the account (V114, FR-114-15; {@link KhmerNoticeText}), or English when it has none.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AccountNoticeMailer {

    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("d MMM yyyy 'at' HH:mm", Locale.ENGLISH);

    private final ObjectProvider<JavaMailSender> mailSender;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${app.mail.from:no-reply@visionmapping.app}")
    private String from;

    @Async(AsyncConfig.MAIL_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void send(AccountNotice notice) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (mailHost.isBlank() || sender == null) {
            log.info("No SMTP server configured: the {} notice was not sent.", notice.kind());
            return;
        }
        for (String to : notice.recipients()) {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            boolean khmer = "km".equals(notice.language());
            message.setSubject(khmer ? KhmerNoticeText.subject(notice.kind()) : subject(notice.kind()));
            message.setText(khmer ? KhmerNoticeText.body(notice) : body(notice));
            try {
                sender.send(message);
            } catch (MailException exception) {
                log.error("Could not send the {} notice to {}", notice.kind(), LogMasks.email(to), exception);
            }
        }
    }

    static String subject(AccountNotice.Kind kind) {
        return switch (kind) {
            case PASSWORD_CHANGED -> "Your Vision Map password was changed";
            case DATA_EXPORTED -> "Your Vision Map data was downloaded";
            case REMINDER_EMAIL_CHANGED -> "Your Vision Map reminder email was changed";
            case ACCOUNT_DELETED -> "Your Vision Map account was deleted";
            case RECOVERY_CODE_USED -> "Your Vision Map recovery code was used";
            case TWO_FACTOR_CHANGED -> "Your Vision Map two-factor sign-in was changed";
            case ROLE_CHANGED -> "Your Vision Map role was changed";
            case ACCOUNT_BLOCKED -> "Your Vision Map account was blocked";
            case ACCOUNT_UNBLOCKED -> "Your Vision Map account was unblocked";
            case ROLE_UPDATED -> "Your Vision Map role now allows different things";
            case ACCOUNT_DELETED_BY_ADMIN -> "Your Vision Map account was deleted by a program admin";
            case BIOMETRIC_DEVICE_ADDED -> "Your Vision Map account has a new fingerprint or face device";
            case BIOMETRIC_DEVICE_REMOVED -> "Your Vision Map fingerprint or face device was removed";
            case BIOMETRIC_KEY_SUSPECT -> "Your Vision Map fingerprint or face sign-in was refused";
            case BIOMETRIC_DEVICES_REMOVED_BY_ADMIN -> "Your Vision Map fingerprint or face devices were removed";
            case BEHAVIOUR_SESSION_ENDED -> "Your Vision Map session was ended";
        };
    }

    /** V102 (FR-102-24): the detail is how many devices there are. */
    private static String devices(String count) {
        return count + ("1".equals(count) ? " fingerprint or face device" : " fingerprint or face devices");
    }

    static String body(AccountNotice notice) {
        String when = WHEN.format(notice.at().atZone(zone(notice.timeZone()))) + " (" + notice.timeZone() + ")";
        String what = switch (notice.kind()) {
            // V91 (FR-91-39): fingerprint or face devices are kept; the detail is how many are saved.
            case PASSWORD_CHANGED -> "The password for your Vision Map account was changed" + (notice.detail() == null ? ""
                    : ". Your " + devices(notice.detail()) + ("1".equals(notice.detail()) ? " still works; check it in " : " still work; check them in ")
                    + "Settings, Security");
            case DATA_EXPORTED -> "All the data in your Vision Map account was downloaded";
            case REMINDER_EMAIL_CHANGED -> "Your Vision Map reminders now go to " + notice.detail();
            case ACCOUNT_DELETED -> "Your Vision Map account and all its data were deleted";
            // V21 TF-FR-15: detail is how many recovery codes are left.
            case RECOVERY_CODE_USED -> "A recovery code was used to sign in to your Vision Map account"
                    + (notice.detail() == null ? "" : " (" + notice.detail() + " left)");
            // V21 TF-FR-09: detail says what changed, for example "turned on with an authenticator app".
            case TWO_FACTOR_CHANGED -> "Two-factor sign-in for your Vision Map account was "
                    + (notice.detail() == null ? "changed" : notice.detail());
            case ROLE_CHANGED -> "A program admin changed your Vision Map role to " + notice.detail();
            case ACCOUNT_BLOCKED -> "A program admin blocked your Vision Map account";
            case ACCOUNT_UNBLOCKED -> "A program admin unblocked your Vision Map account. You can sign in again";
            case ROLE_UPDATED -> "A program admin changed what your Vision Map role (" + notice.detail() + ") allows";
            case ACCOUNT_DELETED_BY_ADMIN -> "A program admin permanently deleted your Vision Map account and its data";
            // V91 (FR-91-22): detail is the device's name.
            case BIOMETRIC_DEVICE_ADDED -> "The device \"" + notice.detail() + "\" can now sign in to your Vision Map "
                    + "account with its fingerprint or face check";
            case BIOMETRIC_DEVICE_REMOVED -> "The device \"" + notice.detail() + "\" can no longer sign in to your "
                    + "Vision Map account";
            // V91 (FR-91-31): the device's use counter went backwards, a sign that its key was copied.
            case BIOMETRIC_KEY_SUSPECT -> "A fingerprint or face sign-in with the device \"" + notice.detail()
                    + "\" was refused because the device may have been copied. Remove it in Settings, Security, "
                    + "and add it again";
            case BIOMETRIC_DEVICES_REMOVED_BY_ADMIN -> "A program admin removed your " + devices(notice.detail())
                    + ". You can still sign in with your password or Google";
            case BEHAVIOUR_SESSION_ENDED -> "A session of your Vision Map account was ended after five wrong codes, when the "
                    + "behaviour check asked to verify it was you";
        };
        if (notice.kind().byAdmin()) {
            String next = switch (notice.kind()) {
                case ACCOUNT_BLOCKED -> "You cannot sign in until it is unblocked. If you think this is a mistake, "
                        + "contact your program admin.";
                case ACCOUNT_DELETED_BY_ADMIN -> "This cannot be undone. If you have questions, contact your program admin.";
                default -> "If you did not expect this, contact your program admin.";
            };
            return """
                    Hello %s,

                    %s on %s.

                    %s
                    """.formatted(notice.fullName(), what, when, next);
        }
        String advice = notice.kind() == AccountNotice.Kind.ACCOUNT_DELETED
                ? "If this was not you, contact your coach or administrator straight away."
                : "If this was not you, change your password now.";
        return """
                Hello %s,

                %s on %s, from %s.

                %s
                """.formatted(notice.fullName(), what, when, notice.browser(), advice);
    }

    static ZoneId zone(String timeZone) {
        try {
            return ZoneId.of(timeZone);
        } catch (RuntimeException exception) {
            return ZoneId.of("UTC");
        }
    }
}
