package com.visionmapping.service;

import com.visionmapping.service.twofactor.TrustedDeviceService;

import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.dto.request.ForgotPasswordRequest;
import com.visionmapping.dto.request.ResetPasswordRequest;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.PasswordResetToken;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.PasswordResetTokenRepository;
import com.visionmapping.service.mail.EmailLanguage;
import com.visionmapping.service.mail.PasswordResetMailer;
import com.visionmapping.service.support.LoginAttemptLimiter;
import com.visionmapping.service.support.PasswordPolicy;
import com.visionmapping.service.support.PasswordResetRateLimiter;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Password recovery by email: prove control of the inbox, then set a new
 * password without knowing the old one.
 *
 * Two properties drive most of the design.
 *
 * <b>Requesting a reset never reveals whether an address has an account.</b>
 * {@link #requestReset} returns the same way for a registered address and an
 * unknown one. An endpoint that answered differently would be a membership
 * oracle: anyone could submit addresses and learn which belong to users, which
 * is exactly the list worth having before attacking passwords.
 *
 * <b>The emailed token is never stored.</b> Only its SHA-256 is, so read access
 * to the table does not let anyone reset an account — the same reasoning that
 * keeps plaintext passwords out of app_users. SHA-256 rather than BCrypt because
 * the token is 32 bytes from SecureRandom: there is no low-entropy secret to
 * slow a guessing attack against, and lookup must be by exact hash.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PasswordResetService {

    /** 256 bits from SecureRandom — not guessable, so the hash need not be slow. */
    private static final int TOKEN_BYTES = 32;

    private final AppUserRepository appUserRepository;
    private final TrustedDeviceService trustedDevices;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordResetMailer mailer;
    private final PasswordResetRateLimiter rateLimiter;
    private final LoginAttemptLimiter loginAttemptLimiter;
    private final AuthSessionService authSessionService;
    private final SecurityEventService securityEvents;
    private final PasswordPolicy passwordPolicy;
    private final Clock clock;
    private final com.visionmapping.service.emailsignin.AddressProofService addressProof;
    private final SecureRandom secureRandom = new SecureRandom();

    /** Long enough to find the mail, short enough that a leaked inbox ages out. */
    @Value("${app.password-reset.ttl-minutes:30}")
    private long ttlMinutes;

    /** Where the emailed link points — the frontend, not this API. */
    @Value("${app.password-reset.reset-url:http://127.0.0.1:5173/reset-password}")
    private String resetUrl;

    /**
     * Issues a reset link if the address belongs to an account, and does nothing
     * observable if it does not.
     *
     * <p>Returns void rather than any indication of what happened. The caller
     * cannot report more than it knows, which is the point.
     */
    public void requestReset(ForgotPasswordRequest request, String clientIp) {
        String email = request.email().trim().toLowerCase();

        // Before the lookup, and unconditionally. Limiting only addresses that
        // have accounts would answer differently for registered and unregistered
        // ones — exactly the disclosure the 204-either-way response prevents.
        rateLimiter.check(email, clientIp);

        Optional<AppUser> found = appUserRepository.findByEmail(email);
        securityEvents.recordForEmail(email, found.map(AppUser::getId).orElse(null),
                SecurityEventType.PASSWORD_RESET_REQUESTED, SecurityOutcome.SUCCESS, found.isEmpty() ? "no account" : null);

        if (found.isEmpty()) {
            // Logged, not answered: an operator can see the attempt, the caller
            // cannot tell this apart from a successful send.
            log.info("Password reset requested for an address with no account");
            return;
        }

        issueFor(found.get());
    }

    /**
     * V23 (UM-FR-28): emails a reset link to a known account. Also used when a
     * program admin sends the reset; the admin never sees the link.
     */
    public void issueFor(AppUser user) {
        // Asking twice must not leave two working links alive. The older one is
        // retired so the most recent mail is the only one that opens the account.
        List<PasswordResetToken> outstanding = tokenRepository.findByUserAndUsedAtIsNull(user);
        Instant now = clock.instant();
        outstanding.forEach(token -> token.setUsedAt(now));
        tokenRepository.saveAll(outstanding);

        byte[] raw = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);

        tokenRepository.save(PasswordResetToken.builder()
                .user(user)
                .tokenHash(hash(token))
                .expiresAt(now.plus(Duration.ofMinutes(ttlMinutes)))
                .build());

        mailer.sendResetLink(user.getEmail(), user.getFullName(), buildLink(token), ttlMinutes,
                EmailLanguage.ofAccount(user.getLanguage()));
    }

    /**
     * V114 (FR-114-20): whether a link would still set a password. Reads only: the link works as before, and the answer
     * names no account and no reason.
     */
    @Transactional(readOnly = true)
    public boolean linkWorks(String rawToken) {
        return tokenRepository.findByTokenHash(hash(rawToken))
                .filter(token -> token.getUsedAt() == null && token.getExpiresAt().isAfter(clock.instant()))
                .isPresent();
    }

    /**
     * Redeems a link and sets the new password.
     *
     * <p>Unlike {@link #requestReset} this one does report failure: the user is
     * holding a link they believe is valid, and "expired" versus "already used"
     * is the difference between requesting a new one and realising the reset
     * already happened. The token is unguessable, so saying which is wrong tells
     * an attacker nothing they could act on.
     */
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken token = tokenRepository.findByTokenHash(hash(request.token())).orElse(null);
        if (token == null) {
            securityEvents.recordFor(null, SecurityEventType.PASSWORD_RESET_COMPLETED, SecurityOutcome.DENIED, "unknown link");
            throw new BusinessRuleException("This reset link is not valid. Request a new one.");
        }

        if (token.getUsedAt() != null) {
            securityEvents.recordFor(token.getUser().getId(), SecurityEventType.PASSWORD_RESET_COMPLETED, SecurityOutcome.DENIED, "link already used");
            throw new BusinessRuleException("This reset link has already been used. Request a new one.");
        }
        if (!token.getExpiresAt().isAfter(clock.instant())) {
            securityEvents.recordFor(token.getUser().getId(), SecurityEventType.PASSWORD_RESET_COMPLETED, SecurityOutcome.DENIED, "link expired");
            throw new BusinessRuleException("This reset link has expired. Request a new one.");
        }

        AppUser user = token.getUser();
        passwordPolicy.check(request.newPassword(), user.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        // V14 (D-14-3): an account created with Google now has a password of its own.
        user.setPasswordSet(true);
        // V93 (FR-93-33): the reset link proved the person owns the mailbox.
        addressProof.proven(user, com.visionmapping.service.emailsignin.AddressProofService.Proof.PASSWORD_RESET);
        appUserRepository.save(user);
        // V21 (TF-FR-24, TF-FR-31): 2FA stays on; remembered browsers must pass the second step again.
        trustedDevices.removeAll(user.getId(), "password reset");

        // Spent before returning, so the same link cannot be replayed — including
        // by anyone who later reads it out of the mailbox.
        token.setUsedAt(clock.instant());
        tokenRepository.save(token);

        // V10 (SEC-07-01): the reset proved the person owns the mailbox, so a
        // sign-in lock on this email (perhaps caused by someone else guessing)
        // is lifted and they can sign in with the new password straight away.
        loginAttemptLimiter.recordSuccess(user.getEmail());
        // V10 (SEC-07-03): whoever had the old password may be signed in
        // somewhere; every session ends and the owner signs in afresh.
        authSessionService.endAllSessions(user.getId());
        securityEvents.recordFor(user.getId(), SecurityEventType.PASSWORD_RESET_COMPLETED, SecurityOutcome.SUCCESS, "all sessions ended");
    }

    private String buildLink(String token) {
        String separator = resetUrl.contains("?") ? "&" : "?";
        return resetUrl + separator + "token=" + token;
    }

    /**
     * SHA-256 of the emailed token. Deterministic on purpose: redemption has to
     * find the row by hash, which a salted scheme could not do.
     */
    private String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            // Every JVM ships SHA-256; if it is missing, failing loudly beats
            // falling back to something weaker.
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}
