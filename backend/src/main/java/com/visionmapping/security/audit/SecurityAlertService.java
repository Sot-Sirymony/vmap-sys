package com.visionmapping.security.audit;

import com.visionmapping.config.AsyncConfig;
import com.visionmapping.entity.SecurityEvent;
import com.visionmapping.repository.SecurityEventRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * V10 (SEC-09-04): turns patterns in the security log into alerts.
 *
 * <p>Rules, each counted over the last {@code window-minutes}:
 * <ul>
 *   <li>{@code failed-logins-per-account} failed or locked sign-ins for one email;</li>
 *   <li>{@code failed-logins-per-ip} from one network, and as many failed Google
 *       sign-ins from one network (V14 GA-FR-34);</li>
 *   <li>{@code refusals-per-user} refused requests (403, or another user's record) by one user;</li>
 *   <li>at once: a reused refresh token (likely theft), the admin role granted,
 *       the Claude API key changed or removed, and AI spending warnings
 *       ({@code AiBudgetWatch}).</li>
 * </ul>
 *
 * <p>Every alert is written to the application log as a WARN line starting
 * "SECURITY ALERT", and emailed to {@code app.security.alerts.email} when that
 * and a mail server are set. The same alert is sent at most once an hour.
 * Alerts never contain an email address, password or token.
 */
@Slf4j
@Service
public class SecurityAlertService {

    private static final Set<SecurityEventType> SIGN_IN_FAILURES =
            Set.of(SecurityEventType.LOGIN_FAILED, SecurityEventType.LOGIN_LOCKED);
    private static final Duration REPEAT_AFTER = Duration.ofHours(1);
    private static final int RECENT_KEPT = 50;
    /** V23 UM-FR-43: more blocks than this by one person within an hour raise an alert. */
    static final int MASS_BLOCKS = 5;
    /** V23 UM-FR-43: giving a role any of these raises an alert. */
    static final List<String> SENSITIVE_PERMISSIONS = List.of("DELETE_USERS", "MANAGE_AI_SETTINGS", "VIEW_SECURITY_LOG", "RESET_TWO_FACTOR");

    private final SecurityEventRepository repository;
    private final Clock clock;
    private final SecurityAlertService self;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final Map<String, Instant> lastSent = new ConcurrentHashMap<>();
    private final Deque<String> recent = new ArrayDeque<>();

    @Value("${app.security.alerts.window-minutes:15}")
    private long windowMinutes;
    @Value("${app.security.alerts.failed-logins-per-account:10}")
    private int failedLoginsPerAccount;
    @Value("${app.security.alerts.failed-logins-per-ip:50}")
    private int failedLoginsPerIp;
    @Value("${app.security.alerts.refusals-per-user:20}")
    private int refusalsPerUser;
    @Value("${app.security.alerts.email-sign-in-requests-per-ip:10}")
    private int emailRequestsPerIp;
    @Value("${app.security.alerts.email-sign-in-mail-failures:5}")
    private int emailMailFailures;
    @Value("${app.security.alerts.email:}")
    private String alertEmail;
    @Value("${spring.mail.host:}")
    private String mailHost;
    @Value("${app.mail.from:no-reply@visionmapping.app}")
    private String from;

    public SecurityAlertService(SecurityEventRepository repository, Clock clock, @Lazy SecurityAlertService self,
                                ObjectProvider<JavaMailSender> mailSender) {
        this.repository = repository;
        this.clock = clock;
        this.self = self;
        this.mailSender = mailSender;
    }

    void consider(SecurityEvent event) {
        Instant since = clock.instant().minus(Duration.ofMinutes(windowMinutes));
        switch (event.getEventType()) {
            case LOGIN_FAILED, LOGIN_LOCKED -> {
                if (event.getSubjectHash() != null && repository.countByEventTypeInAndSubjectHashAndOccurredAtAfter(
                        SIGN_IN_FAILURES, event.getSubjectHash(), since) >= failedLoginsPerAccount) {
                    alert("account:" + event.getSubjectHash(), "Many failed sign-ins for one account (email hash "
                            + event.getSubjectHash().substring(0, 12) + "...) in the last " + windowMinutes + " minutes.");
                }
                if (event.getIpAddress() != null && repository.countByEventTypeInAndIpAddressAndOccurredAtAfter(
                        SIGN_IN_FAILURES, event.getIpAddress(), since) >= failedLoginsPerIp) {
                    alert("ip:" + event.getIpAddress(), "Many failed sign-ins from network " + event.getIpAddress()
                            + " in the last " + windowMinutes + " minutes.");
                }
            }
            // V14 GA-FR-34: failed Google callbacks and code exchanges, with the failed sign-in threshold.
            case GOOGLE_SIGN_IN_FAILED -> {
                if (event.getIpAddress() != null && repository.countByEventTypeInAndIpAddressAndOccurredAtAfter(
                        Set.of(SecurityEventType.GOOGLE_SIGN_IN_FAILED), event.getIpAddress(), since) >= failedLoginsPerIp) {
                    alert("google-ip:" + event.getIpAddress(), "Many failed Google sign-ins from network "
                            + event.getIpAddress() + " in the last " + windowMinutes + " minutes.");
                }
            }
            // V21 TF-NFR-06: failed second steps, with the failed sign-in thresholds; a recovery code on an admin at once.
            case TWO_FACTOR_FAILED -> {
                Set<SecurityEventType> failed = Set.of(SecurityEventType.TWO_FACTOR_FAILED);
                if (event.getSubjectHash() != null && repository.countByEventTypeInAndSubjectHashAndOccurredAtAfter(
                        failed, event.getSubjectHash(), since) >= failedLoginsPerAccount) {
                    alert("2fa-account:" + event.getSubjectHash(), "Many failed two-factor codes for one account (email hash "
                            + event.getSubjectHash().substring(0, 12) + "...) in the last " + windowMinutes + " minutes.");
                }
                if (event.getIpAddress() != null && repository.countByEventTypeInAndIpAddressAndOccurredAtAfter(
                        failed, event.getIpAddress(), since) >= failedLoginsPerIp) {
                    alert("2fa-ip:" + event.getIpAddress(), "Many failed two-factor codes from network "
                            + event.getIpAddress() + " in the last " + windowMinutes + " minutes.");
                }
            }
            // V93 (FR-93-39): one network asking for many addresses, and sign-in emails the mail server did not take.
            case EMAIL_SIGN_IN_REQUESTED -> {
                if (event.getIpAddress() != null && repository.countByEventTypeInAndIpAddressAndOccurredAtAfter(
                        Set.of(SecurityEventType.EMAIL_SIGN_IN_REQUESTED), event.getIpAddress(), since) >= emailRequestsPerIp) {
                    alert("email-ip:" + event.getIpAddress(), "Many email sign-in requests from network "
                            + event.getIpAddress() + " in the last " + windowMinutes + " minutes.");
                }
            }
            case EMAIL_SIGN_IN_MAIL_FAILED -> {
                if (repository.countByEventTypeAndOccurredAtAfter(SecurityEventType.EMAIL_SIGN_IN_MAIL_FAILED, since)
                        >= emailMailFailures) {
                    alert("email-mail", "Sign-in emails failed " + emailMailFailures + " or more times in the last "
                            + windowMinutes + " minutes. Check the mail server; people can still use password or Google.");
                }
            }
            case TWO_FACTOR_RESET_BY_ADMIN -> alert("2fa-reset:" + event.getId(), "User " + event.getActorId()
                    + " reset the two-step sign-in of user " + event.getTargetId() + ".");
            case TWO_FACTOR_DISABLED -> {
                if (event.getDetail() != null && (event.getDetail().startsWith("admin") || event.getDetail().startsWith("coach"))) {
                    alert("2fa-off:" + event.getId(), "Two-step sign-in was turned off by "
                            + event.getDetail().substring(0, event.getDetail().indexOf(',')) + " user " + event.getActorId() + ".");
                }
            }
            case RECOVERY_CODE_USED -> {
                if (event.getDetail() != null && event.getDetail().startsWith("admin")) {
                    alert("recovery:" + event.getId(), "A recovery code was used to sign in to admin user "
                            + event.getActorId() + ".");
                }
            }
            case ACCESS_DENIED, NOT_OWNER -> {
                if (event.getActorId() != null) {
                    long refusals = repository.countByEventTypeAndActorIdAndOccurredAtAfter(SecurityEventType.ACCESS_DENIED, event.getActorId(), since)
                            + repository.countByEventTypeAndActorIdAndOccurredAtAfter(SecurityEventType.NOT_OWNER, event.getActorId(), since);
                    if (refusals >= refusalsPerUser) {
                        alert("refusals:" + event.getActorId(), "User " + event.getActorId() + " was refused "
                                + refusals + " times in the last " + windowMinutes + " minutes (probing other records?).");
                    }
                }
            }
            case REFRESH_TOKEN_REUSED -> alert("reuse:" + event.getActorId() + ":" + event.getTargetId(),
                    "A replaced refresh token was used again for user " + event.getActorId()
                            + "; the session was ended. The token may have been stolen.");
            case ROLE_CHANGED -> {
                // V23: only a role change *to* Admin; "ADMIN -> USER" is a demotion.
                if (event.getDetail() != null && event.getDetail().contains("-> ADMIN")) {
                    alert("admin:" + event.getTargetId(), "The admin role was granted to user " + event.getTargetId()
                            + " by user " + event.getActorId() + ".");
                }
            }
            // V10 SEC-09-04: AiBudgetWatch records each warning once; the detail says what happened.
            // V23 UM-FR-43: an admin blocked at once; more than 5 blocks by one person in an hour.
            // V23 phase 5: deletions count with blocks, and deleting an Admin alerts too.
            case USER_BLOCKED, USER_DELETED_BY_ADMIN -> {
                String verb = event.getEventType() == SecurityEventType.USER_BLOCKED ? "blocked" : "deleted";
                if (event.getDetail() != null && event.getDetail().startsWith("ADMIN")) {
                    alert("admin-" + verb + ":" + event.getId(), "Admin user " + event.getTargetId() + " was " + verb
                            + " by user " + event.getActorId() + ".");
                }
                Instant hourAgo = clock.instant().minus(Duration.ofHours(1));
                if (event.getActorId() != null
                        && repository.countByEventTypeAndActorIdAndOccurredAtAfter(SecurityEventType.USER_BLOCKED, event.getActorId(), hourAgo)
                        + repository.countByEventTypeAndActorIdAndOccurredAtAfter(SecurityEventType.USER_DELETED_BY_ADMIN,
                                event.getActorId(), hourAgo) > MASS_BLOCKS) {
                    alert("mass-block:" + event.getActorId(), "User " + event.getActorId() + " blocked or deleted more than "
                            + MASS_BLOCKS + " accounts within an hour.");
                }
            }
            // V23 UM-FR-43: a role gained a sensitive permission (the detail lists "+PERMISSION" for each one added).
            case ROLE_CREATED, ROLE_UPDATED -> {
                String detail = event.getDetail() == null ? "" : event.getDetail();
                List<String> gained = SENSITIVE_PERMISSIONS.stream().filter(name -> detail.contains("+" + name)).toList();
                if (!gained.isEmpty()) {
                    alert("role-perm:" + event.getId(), "User " + event.getActorId() + " gave a role " + String.join(", ", gained)
                            + " (" + detail.split(";")[0] + ").");
                }
            }
            // V24 SA-FR-08: every change to the sign-in methods.
            case SECURITY_ACCESS_CHANGED -> alert("security-access:" + event.getId(), "User " + event.getActorId()
                    + " changed the sign-in methods: " + event.getDetail());
            case ADMIN_BOOTSTRAPPED -> alert("bootstrap:" + event.getId(), "User " + event.getTargetId()
                    + " was made the first admin from ADMIN_BOOTSTRAP_EMAIL. Remove the setting now.");
            case AI_BUDGET_WARNING -> alert("ai-budget:" + event.getId(), "AI spending: " + event.getDetail());
            case AI_KEY_CHANGED, AI_KEY_REMOVED -> alert("ai-key:" + event.getId(), "The Claude API key was "
                    + (event.getEventType() == SecurityEventType.AI_KEY_CHANGED ? "changed" : "removed")
                    + " by user " + event.getActorId() + ".");
            case BIBLE_KEY_CHANGED, BIBLE_KEY_REMOVED -> alert("bible-key:" + event.getId(), "The YouVersion app key was "
                    + (event.getEventType() == SecurityEventType.BIBLE_KEY_CHANGED ? "changed" : "removed")
                    + " by user " + event.getActorId() + ".");
            default -> {
                // No alert rule for this event.
            }
        }
    }

    /** The latest alerts, newest first, for tests and the admin view. */
    public synchronized List<String> recentAlerts() {
        return List.copyOf(recent);
    }

    private void alert(String key, String message) {
        Instant now = clock.instant();
        Instant previous = lastSent.get(key);
        if (previous != null && previous.plus(REPEAT_AFTER).isAfter(now)) {
            return;
        }
        if (lastSent.size() > 10_000) {
            lastSent.clear();
        }
        lastSent.put(key, now);
        synchronized (this) {
            recent.addFirst(now + " " + message);
            while (recent.size() > RECENT_KEPT) {
                recent.removeLast();
            }
        }
        log.warn("SECURITY ALERT: {}", message);
        if (!alertEmail.isBlank()) {
            self.email(message);
        }
    }

    /** Off the request thread; nothing waits on it. */
    @Async(AsyncConfig.MAIL_EXECUTOR)
    public void email(String message) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (mailHost.isBlank() || sender == null) {
            log.warn("SECURITY ALERT not emailed: no SMTP server is configured.");
            return;
        }
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(from);
        mail.setTo(alertEmail);
        mail.setSubject("[Vision Mapping] Security alert");
        mail.setText(message + "\n\nSee the security log in Settings, or the server log, for details.");
        try {
            sender.send(mail);
        } catch (MailException exception) {
            log.error("Could not email a security alert", exception);
        }
    }
}
