package com.visionmapping.service.emailsignin;

import com.visionmapping.dto.request.EmailSignInCodeRequest;
import com.visionmapping.dto.request.EmailSignInLinkRequest;
import com.visionmapping.dto.request.EmailSignInStartRequest;
import com.visionmapping.dto.response.EmailSignInLinkCheckResponse;
import com.visionmapping.dto.response.EmailSignInStartResponse;
import com.visionmapping.dto.response.SignInAnswer;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.EmailSignInBrowser;
import com.visionmapping.entity.EmailSignInRequest;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.EmailSignInGoneException;
import com.visionmapping.exception.SignInMethodOffException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.EmailSignInBrowserRepository;
import com.visionmapping.repository.EmailSignInRequestRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.admin.SecurityAccessService;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.oauth.OAuthValues;
import com.visionmapping.service.stepup.StepUpCodes;
import com.visionmapping.service.twofactor.TwoFactorCodes;
import com.visionmapping.service.twofactor.TwoFactorProperties;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V93 (BRD V93.0.0, FR-93-12 to FR-93-32): sign in with a link or a code sent by email.
 *
 * <ul>
 *   <li>The link secret has 256 random bits and is stored as its SHA-256; the 8-digit code is stored as a keyed
 *       hash (NFR-93-01). Both work once, for 10 minutes (D-93-7), and a new request cancels the earlier one
 *       (FR-93-24). Neither is ever written to a log.</li>
 *   <li>Every address gets the same answer, in the same time: the email goes out in the background (FR-93-21).</li>
 *   <li>The rules are checked when the email is asked for and again when the link or code is used (FR-93-14).</li>
 *   <li>The code works only in the browser that asked, five tries each (FR-93-27); the link signs in the browser
 *       where Sign in is pressed (FR-93-26).</li>
 *   <li>Wrong codes never count towards the password lock (NFR-93-04).</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
@Transactional
public class EmailSignInService {

    public static final Duration LIFE = Duration.ofMinutes(10);
    public static final Duration RESEND_AFTER = Duration.ofSeconds(60);
    static final int TRIES_PER_CODE = 5;
    static final int CODE_DIGITS = 8;
    public static final String ON_ITS_WAY = "If this address can use email sign-in, an email is on its way. It works for 10 minutes.";
    public static final String CODE_NOT_RIGHT = "That code did not work. Check the newest email, or ask for a new one.";

    private final AppUserRepository users;
    private final EmailSignInRequestRepository requests;
    private final EmailSignInBrowserRepository browsers;
    private final SecurityAccessService securityAccess;
    private final EmailSignInRules rules;
    private final EmailSignInLimiter limiter;
    private final EmailSignInMailer mailer;
    private final AddressProofService addressProof;
    private final EmailFirstQuestionService firstQuestion;
    private final EmailSignInCompletion completion;
    private final TwoFactorProperties secrets;
    private final SecurityEventService securityEvents;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    /** FR-93-21: the answer is the same for every address; only an account allowed to use it gets a link. */
    public EmailSignInStartResponse start(EmailSignInStartRequest request, @Nullable String ip, @Nullable String userAgent) {
        if (!securityAccess.settings().emailSignIn()) {
            // Switch 1 off: the method itself is off for everybody, which reveals nothing about any account.
            throw new SignInMethodOffException(SignInMethodOffException.EMAIL_OFF);
        }
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        limiter.request(email, ip);
        users.findByEmail(email).ifPresentOrElse(user -> startFor(user, request, userAgent),
                () -> securityEvents.recordForEmail(email, null, SecurityEventType.EMAIL_SIGN_IN_REQUESTED,
                        SecurityOutcome.FAILURE, "no account"));
        return new EmailSignInStartResponse(ON_ITS_WAY, LIFE.toSeconds(), RESEND_AFTER.toSeconds());
    }

    private void startFor(AppUser user, EmailSignInStartRequest request, @Nullable String userAgent) {
        boolean khmer = khmer(request.language(), user);
        Optional<EmailSignInRules.Refusal> refusal = rules.refusal(user);
        if (refusal.isPresent()) {
            securityEvents.recordFor(user.getId(), SecurityEventType.EMAIL_SIGN_IN_REFUSED, SecurityOutcome.DENIED,
                    "asked: " + refusal.get().detail());
            if (refusal.get().explained()) {
                // FR-93-19: the email, not the page, says why; it has no link or code.
                mailer.sendNotAvailable(user.getId(), user.getEmail(), khmer);
            }
            return;
        }
        Instant now = clock.instant();
        String link = TwoFactorCodes.newToken();
        String code = newCode();
        EmailSignInRequest saved = requests.save(EmailSignInRequest.builder()
                .user(user)
                .linkHash(TwoFactorCodes.sha256(link))
                .codeHash(secrets.hash(code))
                .browserHash(TwoFactorCodes.sha256(request.browserId()))
                .rememberMe(request.rememberMe())
                .returnPath(OAuthValues.safeReturnPath(request.returnPath()))
                .expiresAt(now.plus(LIFE))
                .createdAt(now)
                .build());
        requests.cancelOpenForUser(user.getId(), saved.getId(), now);
        String device = AccountNotices.describe(userAgent);
        securityEvents.recordFor(user.getId(), SecurityEventType.EMAIL_SIGN_IN_REQUESTED, SecurityOutcome.SUCCESS,
                "from " + device);
        mailer.sendSignIn(user.getId(), user.getEmail(), link, code, LIFE.toMinutes(), now, user.getReminderTimeZone(),
                device, khmer);
    }

    /** FR-93-22, FR-93-27, NFR-93-03: the code, in the browser that asked. */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public SignInAnswer code(EmailSignInCodeRequest request, @Nullable String ip, @Nullable String userAgent) {
        limiter.codeCheck(ip);
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String code = request.code().replaceAll("[\\s-]", "");
        Instant now = clock.instant();
        String browser = TwoFactorCodes.sha256(request.browserId());
        Optional<EmailSignInRequest> open = requests.findByBrowserHashNewestFirst(browser).stream()
                .filter(found -> found.getUser().getEmail().equalsIgnoreCase(email))
                .findFirst()
                .filter(found -> found.isOpen(now));
        if (open.isEmpty()) {
            throw failed(null, "code: no open email for this browser");
        }
        EmailSignInRequest found = open.get();
        AppUser user = found.getUser();
        if (limiter.codesLocked(user.getId())) {
            // NFR-93-03: codes stopped; the link, password and Google still work.
            throw failed(user.getId(), "code: codes stopped for 24 hours");
        }
        if (!code.matches("\\d{" + CODE_DIGITS + "}") || !secrets.matches(found.getCodeHash(), code)) {
            found.setAttempts(found.getAttempts() + 1);
            if (found.getAttempts() >= TRIES_PER_CODE) {
                found.setCancelledAt(now);
            }
            requests.save(found);
            limiter.wrongCode(user.getId());
            throw failed(user.getId(), "code: wrong (" + found.getAttempts() + " of " + TRIES_PER_CODE + ")");
        }
        return use(found, found.isRememberMe(), found.getReturnPath(), request.deviceToken(), request.browserId(), userAgent, "code");
    }

    /** FR-93-25: what the link page shows. Opening the link, by a person or a mail system, uses nothing. */
    @Transactional(readOnly = true)
    public EmailSignInLinkCheckResponse checkLink(String link, @Nullable String browserId) {
        EmailSignInRequest found = openLink(link);
        boolean same = sameBrowser(found, browserId);
        return new EmailSignInLinkCheckResponse(StepUpCodes.mask(found.getUser().getEmail()), same, same && found.isRememberMe(),
                same ? found.getReturnPath() : "/");
    }

    /** FR-93-26, FR-93-28, FR-93-29: Sign in, pressed on the link page. */
    @Transactional(noRollbackFor = EmailSignInGoneException.class)
    public SignInAnswer useLink(EmailSignInLinkRequest request, @Nullable String userAgent) {
        EmailSignInRequest found = openLink(request.link());
        boolean same = sameBrowser(found, request.browserId());
        boolean remember = same ? found.isRememberMe() : Boolean.TRUE.equals(request.rememberMe());
        String returnPath = same ? found.getReturnPath() : "/";
        try {
            return use(found, remember, returnPath, request.deviceToken(), request.browserId(), userAgent, "link");
        } catch (BusinessRuleException refused) {
            throw new EmailSignInGoneException();
        }
    }

    private SignInAnswer use(EmailSignInRequest found, boolean remember, String returnPath, @Nullable String deviceToken,
                             @Nullable String browserId, @Nullable String userAgent, String how) {
        Instant now = clock.instant();
        AppUser user = found.getUser();
        // FR-93-24: using one half cancels the other; the row is used either way.
        found.setUsedAt(now);
        requests.save(found);
        // FR-93-14, FR-93-20: the switches or the account may have changed since the email was sent.
        Optional<EmailSignInRules.Refusal> refusal = rules.refusal(user);
        if (refusal.isPresent()) {
            securityEvents.recordFor(user.getId(), SecurityEventType.EMAIL_SIGN_IN_REFUSED, SecurityOutcome.DENIED,
                    how + ": " + refusal.get().detail());
            throw new BusinessRuleException(CODE_NOT_RIGHT);
        }
        noticeNewBrowser(user, browserId, userAgent, now);
        // FR-93-35: the first proof of an address with someone's password, and no app, asks the owner first.
        if (addressProof.ownerQuestionNeeded(user, rules.hasAuthenticatorApp(user))) {
            found.setRememberMe(remember);
            found.setReturnPath(returnPath);
            return firstQuestion.ask(found);
        }
        addressProof.proven(user, AddressProofService.Proof.EMAIL_SIGN_IN);
        return completion.complete(user, remember, returnPath, deviceToken, how);
    }

    /** FR-93-31: the first email sign-in from a browser this account has not used before sends a short notice. */
    private void noticeNewBrowser(AppUser user, @Nullable String browserId, @Nullable String userAgent, Instant now) {
        if (browserId == null || browserId.isBlank()) {
            mailer.sendNewBrowser(user.getId(), user.getEmail(), now, user.getReminderTimeZone(),
                    AccountNotices.describe(userAgent), khmer(null, user));
            return;
        }
        String hash = TwoFactorCodes.sha256(browserId);
        Optional<EmailSignInBrowser> seen = browsers.findByUserIdAndBrowserHash(user.getId(), hash);
        if (seen.isPresent()) {
            seen.get().setLastUsedAt(now);
            return;
        }
        browsers.save(EmailSignInBrowser.builder().userId(user.getId()).browserHash(hash).createdAt(now).lastUsedAt(now).build());
        mailer.sendNewBrowser(user.getId(), user.getEmail(), now, user.getReminderTimeZone(),
                AccountNotices.describe(userAgent), khmer(null, user));
    }

    private EmailSignInRequest openLink(@Nullable String link) {
        if (link == null || link.isBlank() || link.length() > 100) {
            throw new EmailSignInGoneException();
        }
        Instant now = clock.instant();
        return requests.findByLinkHash(TwoFactorCodes.sha256(link.trim()))
                .filter(found -> found.isOpen(now))
                .orElseThrow(EmailSignInGoneException::new);
    }

    private static boolean sameBrowser(EmailSignInRequest found, @Nullable String browserId) {
        return browserId != null && !browserId.isBlank()
                && TwoFactorCodes.sameHash(found.getBrowserHash(), TwoFactorCodes.sha256(browserId));
    }

    /** The same answer for every failure, so a code check tells a stranger nothing. */
    private BusinessRuleException failed(@Nullable Long userId, String detail) {
        securityEvents.recordFor(userId, SecurityEventType.EMAIL_SIGN_IN_FAILED, SecurityOutcome.FAILURE, detail);
        return new BusinessRuleException(CODE_NOT_RIGHT);
    }

    private String newCode() {
        StringBuilder code = new StringBuilder(CODE_DIGITS);
        for (int digit = 0; digit < CODE_DIGITS; digit++) {
            code.append(random.nextInt(10));
        }
        return code.toString();
    }

    private static boolean khmer(@Nullable String language, AppUser user) {
        String chosen = language != null && !language.isBlank() ? language : user.getLanguage();
        return "km".equalsIgnoreCase(chosen);
    }

    /** NFR-93-09: used and old requests go after 24 hours. */
    public int deleteOld() {
        Instant now = clock.instant();
        int requestsGone = requests.deleteCreatedBefore(now.minus(Duration.ofHours(24)));
        browsers.deleteLastUsedBefore(now.minus(Duration.ofDays(365)));
        return requestsGone;
    }
}
