package com.visionmapping.service.emailsignin;

import com.visionmapping.dto.request.EmailFirstAnswerRequest;
import com.visionmapping.dto.response.EmailFirstQuestionResponse;
import com.visionmapping.dto.response.SignInAnswer;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.EmailSignInRequest;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.EmailSignInRequestRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.stepup.StepUpCodes;
import com.visionmapping.service.support.PasswordPolicy;
import com.visionmapping.service.twofactor.TrustedDeviceService;
import com.visionmapping.service.twofactor.TwoFactorCodes;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V93 (FR-93-35 to FR-93-37): "This is the first time you open VMS from your
 * email. Did you create the password of this account?". Asked before any
 * session exists; the account opens only after an answer, and the answer is in
 * the security log. "No, remove it" ends every other session and replaces the
 * stranger's password, trusted devices and saved passkeys with a new password
 * of the owner's, so the account never has email as its only way in (BO-93-2).
 * Email sign-in never removes or skips an authenticator app.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class EmailFirstQuestionService {

    static final Duration QUESTION_LIFE = Duration.ofMinutes(10);
    public static final String GONE = "This question has expired. Sign in by email again.";
    public static final String NEW_PASSWORD_NEEDED = "Choose a new password to replace the one you did not create.";
    /** Fits auth_sessions.revoked_reason (40). */
    static final String SESSIONS_ENDED_REASON = "password removed by owner";

    private final EmailSignInRequestRepository requests;
    private final AppUserRepository users;
    private final EmailSignInRules rules;
    private final AddressProofService addressProof;
    private final PasswordPolicy passwordPolicy;
    private final PasswordEncoder passwordEncoder;
    private final AuthSessionService authSessions;
    private final TrustedDeviceService trustedDevices;
    private final EmailSignInCompletion completion;
    private final SecurityEventService securityEvents;
    private final Clock clock;

    /** FR-93-35: asks the question for a request whose link or code was just used. */
    public EmailFirstQuestionResponse ask(EmailSignInRequest request) {
        String token = TwoFactorCodes.newToken();
        Instant expires = clock.instant().plus(QUESTION_LIFE);
        request.setQuestionHash(TwoFactorCodes.sha256(token));
        request.setQuestionExpiresAt(expires);
        requests.save(request);
        return new EmailFirstQuestionResponse(EmailFirstQuestionResponse.STATUS, token,
                StepUpCodes.mask(request.getUser().getEmail()), expires, request.isRememberMe(), request.getReturnPath());
    }

    /** FR-93-36, FR-93-37: the answer, then the session (or the second step). */
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public SignInAnswer answer(EmailFirstAnswerRequest answer) {
        Instant now = clock.instant();
        EmailSignInRequest request = open(answer.questionToken(), now);
        AppUser user = request.getUser();
        // FR-93-14: the switches or the account may have changed since the email was used.
        if (!rules.allowed(user)) {
            request.setAnsweredAt(now);
            securityEvents.recordFor(user.getId(), SecurityEventType.EMAIL_SIGN_IN_REFUSED, SecurityOutcome.DENIED,
                    "first question: " + rules.refusal(user).map(EmailSignInRules.Refusal::detail).orElse("refused"));
            throw new BusinessRuleException(GONE);
        }
        boolean keep = Boolean.TRUE.equals(answer.keepPassword());
        if (!keep) {
            String newPassword = answer.newPassword();
            if (newPassword == null || newPassword.isBlank()) {
                throw new BusinessRuleException(NEW_PASSWORD_NEEDED);
            }
            passwordPolicy.check(newPassword, user.getEmail());
        }
        request.setAnsweredAt(now);
        requests.save(request);
        boolean remember = request.isRememberMe();
        String returnPath = request.getReturnPath();
        Long userId = user.getId();
        if (keep) {
            addressProof.proven(user, AddressProofService.Proof.EMAIL_SIGN_IN, "owner kept the password");
        } else {
            removeStrangersPassword(user, answer.newPassword());
        }
        AppUser account = users.findById(userId).orElseThrow(() -> new BusinessRuleException(GONE));
        return completion.complete(account, remember, returnPath, answer.deviceToken(), "first email sign-in");
    }

    /** FR-93-36: the stranger's password, sessions and remembered browsers stop working. */
    private void removeStrangersPassword(AppUser user, @Nullable String newPassword) {
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setPasswordSet(true);
        addressProof.proven(user, AddressProofService.Proof.EMAIL_SIGN_IN, "owner removed the password");
        users.saveAndFlush(user);
        Long userId = user.getId();
        int ended = authSessions.endAllSessions(userId, SESSIONS_ENDED_REASON);
        trustedDevices.removeAll(userId, SESSIONS_ENDED_REASON);
        // When V91 (passkeys) is merged: remove the account's passkeys saved before now here as well (FR-93-36).
        securityEvents.recordFor(userId, SecurityEventType.PASSWORD_REMOVED_BY_OWNER, SecurityOutcome.SUCCESS,
                "new password set; " + ended + " sessions ended; trusted devices removed");
    }

    private EmailSignInRequest open(@Nullable String token, Instant now) {
        if (token == null || token.isBlank() || token.length() > 100) {
            throw new BusinessRuleException(GONE);
        }
        return requests.findByQuestionHash(TwoFactorCodes.sha256(token.trim()))
                .filter(found -> found.getAnsweredAt() == null && found.getQuestionExpiresAt() != null
                        && found.getQuestionExpiresAt().isAfter(now))
                .orElseThrow(() -> new BusinessRuleException(GONE));
    }
}
