package com.visionmapping.service.support;

import com.visionmapping.exception.TooManyRequestsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * V10 (SEC-06-02): fixed-window limits for the endpoints that can be abused
 * by repetition: registration, cohort join codes, opening a share link and
 * Excel import. Sign-in, password reset and AI requests keep their own
 * limiters. Over a limit, the caller gets 429 with how long to wait.
 *
 * <p>ASVS F-04: counts live in Redis when it is configured ({@link SharedCounters}),
 * so a restart does not clear them. Without Redis, or while it does not answer,
 * they live in memory on this instance as before.
 */
@Slf4j
@Component
public class RequestRateLimiter {

    /** The protected actions, each with its own counts. */
    public enum Action {
        REGISTRATION("Too many new accounts from this network. Try again later."),
        JOIN_CODE("Too many join code attempts. Try again later."),
        SHARED_PLAN("Too many requests for shared plans from this network. Try again in a minute."),
        EXCEL_IMPORT("Too many imports in a short time. Try again later."),
        // V108 (FR-110-06): a check reads a whole workbook too; people may try a few files for each import.
        EXCEL_CHECK("Too many files checked in a short time. Try again later."),
        // V134 (NFR-134-03): each upload is unpacked and checked.
        SITUATION_FILE("You have uploaded 10 files in the last hour. Try again later."),
        // V18 MR-NFR-05: each report download builds a whole workbook or deck.
        REPORT_EXPORT("Too many report downloads in a short time. Try again in a few minutes."),
        // V19 RM-NFR-07: share links made per account per day, and views of one shared report per minute.
        REPORT_SHARE("You have made 20 share links today. Try again tomorrow."),
        SHARED_REPORT("Too many requests for this shared report. Try again in a minute."),
        // V20 SV-NFR-06: code checks per person; the hourly and daily send limits are counted in the database.
        STEP_UP_VERIFY("Too many code attempts. Wait a few minutes and ask for a new code."),
        // V14 GA-SEC-09: each Google sign-in step, per network.
        GOOGLE_SIGN_IN("Too many Google sign-in attempts from this network. Try again in a few minutes."),
        // V21 TF-NFR-04: second-step checks per network, and a new email code once a minute per challenge.
        TWO_FACTOR_VERIFY("Too many sign-in code attempts from this network. Try again in a few minutes."),
        TWO_FACTOR_RESEND("Wait a minute before asking for a new code."),
        // V21 Phase 5 (threat model, sign-in D): sign-in code emails per account, so a known password cannot flood a mailbox.
        TWO_FACTOR_EMAIL("Too many sign-in codes were emailed. Use a recovery code or try again later."),
        // V91 NFR-91-04: biometric sign-in steps per network, and new devices per person.
        BIOMETRIC_SIGN_IN("Too many fingerprint or face sign-in attempts from this network. Try again in a few minutes."),
        BIOMETRIC_ADD("You have added 10 devices in the last hour. Try again later."),
        // V23 UM-FR-44: role changes, blocks and other user management, per person.
        USER_ADMIN("Too many account changes in a short time. Wait a few minutes and try again."),
        // V23 phase 5: checking and accepting invitation links, per network.
        INVITATION("Too many invitation attempts from this network. Try again in a few minutes."),
        // V114 (FR-114-20): opening the page of a reset link, per network.
        RESET_LINK("Too many reset links were opened from this network. Try again in a few minutes."),
        // V72 NFR-72-03: the Claude connector. Tool calls per person per minute and per day; sign-in steps.
        CONNECTOR_CALL("Too many requests from Claude. Try again in a minute."),
        CONNECTOR_DAY("You have reached today's limit of requests from Claude. Try again tomorrow."),
        // V90 (FR-90-32): asking how a batch goes has its own limit, so watching never uses up the calls above.
        CONNECTOR_WATCH("Too many questions about batches from Claude. Try again in a minute."),
        CONNECTOR_AUTHORIZE("Too many attempts to connect an app from this network. Try again later."),
        CONNECTOR_TOKEN("Too many token requests from this app. Try again in a few minutes."),
        CONNECTOR_REGISTER("Too many app registrations from this network. Try again later."),
        // V87 (NFR-87-01): the links in a reminder, per network and per link.
        REMINDER_LINK("Too many tries. Wait a minute and open the link again.");

        private final String message;

        Action(String message) {
            this.message = message;
        }
    }

    private static final int CHECKS_PER_IMPORT = 3;
    static final int MAX_TRACKED_KEYS = 20_000;

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final Clock clock;
    private final Map<Action, Limit> limits;
    private final SharedCounters sharedCounters;

    /** The limits Spring uses: the original settings and the V72 connector's (NFR-72-03). */
    @org.springframework.beans.factory.annotation.Autowired
    public RequestRateLimiter(
            Clock clock,
            SharedCounters sharedCounters,
            @Value("${app.security.rate-limit.registration-per-ip:10}") int registrationLimit,
            @Value("${app.security.rate-limit.registration-window-minutes:60}") long registrationWindow,
            @Value("${app.security.rate-limit.join-code-per-key:10}") int joinCodeLimit,
            @Value("${app.security.rate-limit.join-code-window-minutes:15}") long joinCodeWindow,
            @Value("${app.security.rate-limit.shared-plan-per-ip:30}") int sharedPlanLimit,
            @Value("${app.security.rate-limit.shared-plan-window-minutes:1}") long sharedPlanWindow,
            @Value("${app.security.rate-limit.excel-import-per-user:10}") int importLimit,
            @Value("${app.security.rate-limit.excel-import-window-minutes:60}") long importWindow,
            @Value("${app.security.rate-limit.report-export-per-user:30}") int reportLimit,
            @Value("${app.security.rate-limit.report-export-window-minutes:10}") long reportWindow,
            @Value("${app.security.rate-limit.report-share-per-user:20}") int shareLimit,
            @Value("${app.security.rate-limit.report-share-window-minutes:1440}") long shareWindow,
            @Value("${app.security.rate-limit.shared-report-per-token:60}") int sharedReportLimit,
            @Value("${app.security.rate-limit.shared-report-window-minutes:1}") long sharedReportWindow,
            @Value("${app.security.rate-limit.step-up-verify-per-user:20}") int stepUpVerifyLimit,
            @Value("${app.security.rate-limit.step-up-verify-window-minutes:10}") long stepUpVerifyWindow,
            @Value("${app.security.rate-limit.google-sign-in-per-ip:60}") int googleLimit,
            @Value("${app.security.rate-limit.google-sign-in-window-minutes:15}") long googleWindow,
            @Value("${app.security.rate-limit.two-factor-verify-per-ip:30}") int twoFactorVerifyLimit,
            @Value("${app.security.rate-limit.two-factor-verify-window-minutes:15}") long twoFactorVerifyWindow,
            @Value("${app.security.rate-limit.two-factor-email-per-user:5}") int twoFactorEmailLimit,
            @Value("${app.security.rate-limit.two-factor-email-window-minutes:60}") long twoFactorEmailWindow,
            @Value("${app.security.rate-limit.user-admin-per-user:30}") int userAdminLimit,
            @Value("${app.security.rate-limit.user-admin-window-minutes:10}") long userAdminWindow,
            @Value("${app.connector.rate-limit.calls-per-minute:60}") int callsPerMinute,
            @Value("${app.connector.rate-limit.calls-per-day:2000}") int callsPerDay,
            @Value("${app.connector.rate-limit.authorize-per-hour:20}") int authorizePerHour,
            @Value("${app.connector.rate-limit.token-per-15-minutes:300}") int tokenPerQuarter,
            @Value("${app.connector.rate-limit.register-per-hour:20}") int registerPerHour) {
        this(clock, sharedCounters, registrationLimit, registrationWindow, joinCodeLimit, joinCodeWindow, sharedPlanLimit,
                sharedPlanWindow, importLimit, importWindow, reportLimit, reportWindow, shareLimit, shareWindow,
                sharedReportLimit, sharedReportWindow, stepUpVerifyLimit, stepUpVerifyWindow, googleLimit, googleWindow,
                twoFactorVerifyLimit, twoFactorVerifyWindow, twoFactorEmailLimit, twoFactorEmailWindow, userAdminLimit,
                userAdminWindow);
        limits.put(Action.CONNECTOR_CALL, new Limit(callsPerMinute, Duration.ofMinutes(1)));
        limits.put(Action.CONNECTOR_DAY, new Limit(callsPerDay, Duration.ofDays(1)));
        limits.put(Action.CONNECTOR_AUTHORIZE, new Limit(authorizePerHour, Duration.ofHours(1)));
        limits.put(Action.CONNECTOR_TOKEN, new Limit(tokenPerQuarter, Duration.ofMinutes(15)));
        limits.put(Action.CONNECTOR_REGISTER, new Limit(registerPerHour, Duration.ofHours(1)));
    }

    /** The limits before V72, with the connector's defaults; for callers that build this class by hand. */
    public RequestRateLimiter(
            Clock clock,
            SharedCounters sharedCounters,
            @Value("${app.security.rate-limit.registration-per-ip:10}") int registrationLimit,
            @Value("${app.security.rate-limit.registration-window-minutes:60}") long registrationWindow,
            @Value("${app.security.rate-limit.join-code-per-key:10}") int joinCodeLimit,
            @Value("${app.security.rate-limit.join-code-window-minutes:15}") long joinCodeWindow,
            @Value("${app.security.rate-limit.shared-plan-per-ip:30}") int sharedPlanLimit,
            @Value("${app.security.rate-limit.shared-plan-window-minutes:1}") long sharedPlanWindow,
            @Value("${app.security.rate-limit.excel-import-per-user:10}") int importLimit,
            @Value("${app.security.rate-limit.excel-import-window-minutes:60}") long importWindow,
            @Value("${app.security.rate-limit.report-export-per-user:30}") int reportLimit,
            @Value("${app.security.rate-limit.report-export-window-minutes:10}") long reportWindow,
            @Value("${app.security.rate-limit.report-share-per-user:20}") int shareLimit,
            @Value("${app.security.rate-limit.report-share-window-minutes:1440}") long shareWindow,
            @Value("${app.security.rate-limit.shared-report-per-token:60}") int sharedReportLimit,
            @Value("${app.security.rate-limit.shared-report-window-minutes:1}") long sharedReportWindow,
            @Value("${app.security.rate-limit.step-up-verify-per-user:20}") int stepUpVerifyLimit,
            @Value("${app.security.rate-limit.step-up-verify-window-minutes:10}") long stepUpVerifyWindow,
            @Value("${app.security.rate-limit.google-sign-in-per-ip:60}") int googleLimit,
            @Value("${app.security.rate-limit.google-sign-in-window-minutes:15}") long googleWindow,
            @Value("${app.security.rate-limit.two-factor-verify-per-ip:30}") int twoFactorVerifyLimit,
            @Value("${app.security.rate-limit.two-factor-verify-window-minutes:15}") long twoFactorVerifyWindow,
            @Value("${app.security.rate-limit.two-factor-email-per-user:5}") int twoFactorEmailLimit,
            @Value("${app.security.rate-limit.two-factor-email-window-minutes:60}") long twoFactorEmailWindow,
            @Value("${app.security.rate-limit.user-admin-per-user:30}") int userAdminLimit,
            @Value("${app.security.rate-limit.user-admin-window-minutes:10}") long userAdminWindow) {
        this.clock = Objects.requireNonNull(clock, "clock");
        this.sharedCounters = Objects.requireNonNull(sharedCounters, "sharedCounters");
        this.limits = new java.util.EnumMap<>(Map.ofEntries(
                Map.entry(Action.REGISTRATION, new Limit(registrationLimit, Duration.ofMinutes(registrationWindow))),
                Map.entry(Action.JOIN_CODE, new Limit(joinCodeLimit, Duration.ofMinutes(joinCodeWindow))),
                Map.entry(Action.SHARED_PLAN, new Limit(sharedPlanLimit, Duration.ofMinutes(sharedPlanWindow))),
                Map.entry(Action.EXCEL_IMPORT, new Limit(importLimit, Duration.ofMinutes(importWindow))),
                Map.entry(Action.EXCEL_CHECK, new Limit(CHECKS_PER_IMPORT * importLimit, Duration.ofMinutes(importWindow))),
                Map.entry(Action.REPORT_EXPORT, new Limit(reportLimit, Duration.ofMinutes(reportWindow))),
                Map.entry(Action.REPORT_SHARE, new Limit(shareLimit, Duration.ofMinutes(shareWindow))),
                Map.entry(Action.SHARED_REPORT, new Limit(sharedReportLimit, Duration.ofMinutes(sharedReportWindow))),
                Map.entry(Action.STEP_UP_VERIFY, new Limit(stepUpVerifyLimit, Duration.ofMinutes(stepUpVerifyWindow))),
                Map.entry(Action.GOOGLE_SIGN_IN, new Limit(googleLimit, Duration.ofMinutes(googleWindow))),
                Map.entry(Action.TWO_FACTOR_VERIFY, new Limit(twoFactorVerifyLimit, Duration.ofMinutes(twoFactorVerifyWindow))),
                Map.entry(Action.TWO_FACTOR_RESEND, new Limit(1, Duration.ofMinutes(1))),
                Map.entry(Action.TWO_FACTOR_EMAIL, new Limit(twoFactorEmailLimit, Duration.ofMinutes(twoFactorEmailWindow))),
                // V91 NFR-91-04: as many sign-in attempts as two-step codes; 10 new devices per person per hour.
                Map.entry(Action.BIOMETRIC_SIGN_IN, new Limit(twoFactorVerifyLimit, Duration.ofMinutes(twoFactorVerifyWindow))),
                Map.entry(Action.BIOMETRIC_ADD, new Limit(10, Duration.ofHours(1))),
                Map.entry(Action.USER_ADMIN, new Limit(userAdminLimit, Duration.ofMinutes(userAdminWindow))),
                Map.entry(Action.SITUATION_FILE, new Limit(10, Duration.ofHours(1))),
                Map.entry(Action.INVITATION, new Limit(20, Duration.ofMinutes(15))),
                Map.entry(Action.RESET_LINK, new Limit(20, Duration.ofMinutes(15))),
                Map.entry(Action.CONNECTOR_CALL, new Limit(60, Duration.ofMinutes(1))),
                Map.entry(Action.CONNECTOR_DAY, new Limit(2000, Duration.ofDays(1))),
                Map.entry(Action.CONNECTOR_WATCH, new Limit(60, Duration.ofMinutes(1))),
                Map.entry(Action.CONNECTOR_AUTHORIZE, new Limit(20, Duration.ofHours(1))),
                Map.entry(Action.CONNECTOR_TOKEN, new Limit(300, Duration.ofMinutes(15))),
                Map.entry(Action.CONNECTOR_REGISTER, new Limit(20, Duration.ofHours(1))),
                Map.entry(Action.REMINDER_LINK, new Limit(30, Duration.ofMinutes(1)))));
    }

    /**
     * Counts one attempt by {@code key} (an IP address or a user id).
     *
     * @throws TooManyRequestsException over the limit, with the seconds left in the window
     */
    public void check(Action action, String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        Limit limit = limits.get(action);
        Instant now = clock.instant();
        String compositeKey = action.name() + ":" + key;
        if (sharedCounters.enabled()) {
            try {
                SharedCounters.Hit hit = sharedCounters.hit("rate:" + compositeKey, limit.window());
                if (hit.count() > limit.max()) {
                    throw new TooManyRequestsException(action.message, Math.max(1, hit.remaining().toSeconds()));
                }
                return;
            } catch (SharedCounters.Unavailable unavailable) {
                // Fall back to this instance's own counts below.
            }
        }
        if (!windows.containsKey(compositeKey) && windows.size() >= MAX_TRACKED_KEYS) {
            windows.values().removeIf(window -> !window.endsAt().isAfter(now));
            if (windows.size() >= MAX_TRACKED_KEYS) {
                // Fail closed: a full table means a flood, not normal use.
                log.warn("Rate-limit table is full; refusing {}", action);
                throw new TooManyRequestsException(action.message, limit.window().toSeconds());
            }
        }
        Window window = windows.compute(compositeKey, (ignored, existing) ->
                existing == null || !existing.endsAt().isAfter(now)
                        ? new Window(now.plus(limit.window()), 1)
                        : new Window(existing.endsAt(), existing.count() + 1));
        if (window.count() > limit.max()) {
            long wait = Math.max(1, Duration.between(now, window.endsAt()).toSeconds());
            throw new TooManyRequestsException(action.message, wait);
        }
    }

    private record Limit(int max, Duration window) {
    }

    private record Window(Instant endsAt, int count) {
    }
}
