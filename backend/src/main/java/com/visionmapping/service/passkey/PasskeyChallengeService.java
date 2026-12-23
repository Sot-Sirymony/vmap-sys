package com.visionmapping.service.passkey;

import com.visionmapping.entity.WebAuthnChallenge;
import com.visionmapping.entity.WebAuthnChallenge.Purpose;
import com.visionmapping.exception.PasskeyException;
import com.visionmapping.repository.WebAuthnChallengeRepository;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Objects;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * V91 (NFR-91-02, NFR-91-09): one-time WebAuthn challenges, kept in the
 * database because VMS keeps no server session.
 *
 * <p>A challenge is 32 random bytes, lives 5 minutes, and is stored only as
 * its SHA-256 with its purpose and, for adding a device or "Verify it's you",
 * the person, session and action. {@link #use} finds it by the challenge the
 * device signed and uses it up in its own transaction, so a refused attempt
 * still uses it: a replay always fails.
 */
@Slf4j
@Service
public class PasskeyChallengeService {

    static final Duration LIFE = Duration.ofMinutes(5);
    static final int BYTES = 32;

    private final WebAuthnChallengeRepository repository;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public PasskeyChallengeService(WebAuthnChallengeRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /** A new challenge for one purpose, tied to the person, session and action where given. */
    @Transactional
    public byte[] issue(Purpose purpose, @Nullable Long userId, @Nullable Long sessionId, @Nullable String action) {
        byte[] challenge = new byte[BYTES];
        random.nextBytes(challenge);
        Instant now = clock.instant();
        repository.save(WebAuthnChallenge.builder()
                .challengeHash(hash(challenge))
                .purpose(purpose)
                .userId(userId)
                .sessionId(sessionId)
                .action(action)
                .expiresAt(now.plus(LIFE))
                .createdAt(now)
                .build());
        return challenge;
    }

    /**
     * Uses up the challenge the device signed. It must exist for this purpose, be unused and in time, and belong
     * to the same person, session and action. Committed on its own, so the challenge is used even if the rest of
     * the check then fails.
     *
     * @throws PasskeyException (410) otherwise
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = PasskeyException.class)
    public void use(byte[] challenge, Purpose purpose, @Nullable Long userId, @Nullable Long sessionId,
                    @Nullable String action) {
        if (challenge == null || challenge.length != BYTES) {
            throw PasskeyException.ended();
        }
        WebAuthnChallenge found = repository.findByChallengeHashAndPurpose(hash(challenge), purpose)
                .orElseThrow(PasskeyException::ended);
        if (repository.use(found.getId(), clock.instant()) != 1) {
            throw PasskeyException.ended();
        }
        boolean sameOwner = Objects.equals(found.getUserId(), userId) && Objects.equals(found.getSessionId(), sessionId)
                && Objects.equals(found.getAction(), action);
        if (!sameOwner) {
            throw PasskeyException.ended();
        }
    }

    /** NFR-91-09: challenges that ran out more than a day ago. */
    @Scheduled(cron = "${app.webauthn.cleanup-cron:0 50 3 * * *}")
    @Transactional
    public void deleteExpired() {
        int deleted = repository.deleteExpiredBefore(clock.instant().minus(Duration.ofDays(1)));
        if (deleted > 0) {
            log.info("Deleted {} old passkey challenges", deleted);
        }
    }

    public static String hash(byte[] challenge) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(challenge));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
