package com.visionmapping.service.emailsignin;

import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.service.support.SharedCounters;
import com.visionmapping.service.twofactor.TwoFactorCodes;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * V93 (NFR-93-02, NFR-93-03): the limits of email sign-in.
 *
 * <ul>
 *   <li>Per address: 3 emails in 15 minutes and 10 a day, counted before the account is looked up, so an unknown
 *       address counts the same as a known one.</li>
 *   <li>Per network: 20 requests and 30 code checks in 15 minutes.</li>
 *   <li>Per account: 10 wrong codes in 24 hours stop codes (not links, password or Google) for 24 hours.</li>
 * </ul>
 *
 * <p>Addresses are kept only as hashes. Counts live in Redis when it is set up ({@link SharedCounters}); otherwise,
 * or while Redis does not answer, in a bounded table on this instance that refuses new keys when full.
 */
@Component
public class EmailSignInLimiter {

    static final int PER_ADDRESS_SHORT = 3;
    static final int PER_ADDRESS_DAY = 10;
    static final int PER_NETWORK_REQUESTS = 20;
    static final int PER_NETWORK_CODES = 30;
    static final int WRONG_CODES_PER_ACCOUNT = 10;
    static final Duration SHORT = Duration.ofMinutes(15);
    static final Duration DAY = Duration.ofHours(24);
    static final int MAX_TRACKED_KEYS = 10_000;
    private static final String PREFIX = "email-sign-in:";

    public static final String TOO_MANY_FOR_ADDRESS = "Too many sign-in emails for this address. Try again later.";
    public static final String TOO_MANY_FROM_NETWORK = "Too many sign-in attempts from this network. Try again later.";

    private final Clock clock;
    private final SharedCounters shared;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    @Autowired
    public EmailSignInLimiter(Clock clock, SharedCounters shared) {
        this.clock = clock;
        this.shared = shared;
    }

    /** NFR-93-02: before an email is sent, whoever the address belongs to. */
    public void request(String email, @Nullable String ip) {
        if (ip != null && !ip.isBlank()) {
            consume("ip:req:" + ip, PER_NETWORK_REQUESTS, SHORT, TOO_MANY_FROM_NETWORK);
        }
        String address = TwoFactorCodes.sha256(email.trim().toLowerCase(java.util.Locale.ROOT));
        consume("addr:short:" + address, PER_ADDRESS_SHORT, SHORT, TOO_MANY_FOR_ADDRESS);
        consume("addr:day:" + address, PER_ADDRESS_DAY, DAY, TOO_MANY_FOR_ADDRESS);
    }

    /** NFR-93-02: before a code is checked. */
    public void codeCheck(@Nullable String ip) {
        if (ip != null && !ip.isBlank()) {
            consume("ip:code:" + ip, PER_NETWORK_CODES, SHORT, TOO_MANY_FROM_NETWORK);
        }
    }

    /** NFR-93-03: codes are stopped for this account. */
    public boolean codesLocked(Long userId) {
        String key = "lock:" + userId;
        if (shared.enabled()) {
            try {
                return shared.remaining(PREFIX + key).isPresent();
            } catch (SharedCounters.Unavailable unavailable) {
                // Fall back to this instance's own lock below.
            }
        }
        Window lock = windows.get(key);
        return lock != null && lock.expiresAt.isAfter(clock.instant());
    }

    /** NFR-93-03: one more wrong code for this account; the tenth in 24 hours stops codes for 24 hours. */
    public void wrongCode(Long userId) {
        if (hit("wrong:" + userId, DAY) < WRONG_CODES_PER_ACCOUNT) {
            return;
        }
        String key = "lock:" + userId;
        if (shared.enabled()) {
            try {
                shared.set(PREFIX + key, DAY);
                return;
            } catch (SharedCounters.Unavailable unavailable) {
                // Fall back to this instance's own lock below.
            }
        }
        windows.put(key, new Window(clock.instant().plus(DAY), 1));
    }

    private void consume(String key, int limit, Duration window, String message) {
        if (hit(key, window) > limit) {
            throw new TooManyRequestsException(message);
        }
    }

    /** Counts one more, in Redis or here; a full table answers "too many". */
    private long hit(String key, Duration window) {
        if (shared.enabled()) {
            try {
                return shared.hit(PREFIX + key, window).count();
            } catch (SharedCounters.Unavailable unavailable) {
                // Fall back to this instance's own counts below.
            }
        }
        Instant now = clock.instant();
        if (!windows.containsKey(key) && windows.size() >= MAX_TRACKED_KEYS && !purgeExpired(now)) {
            // Full: refuse rather than grow without bound.
            return Long.MAX_VALUE;
        }
        return windows.compute(key, (ignored, existing) -> existing != null && existing.expiresAt.isAfter(now)
                ? new Window(existing.expiresAt, existing.count + 1)
                : new Window(now.plus(window), 1)).count;
    }

    private boolean purgeExpired(Instant now) {
        int before = windows.size();
        Iterator<Map.Entry<String, Window>> iterator = windows.entrySet().iterator();
        while (iterator.hasNext()) {
            if (!iterator.next().getValue().expiresAt.isAfter(now)) {
                iterator.remove();
            }
        }
        return windows.size() < before;
    }

    private record Window(Instant expiresAt, long count) {
    }
}
