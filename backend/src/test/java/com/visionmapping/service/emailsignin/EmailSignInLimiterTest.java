package com.visionmapping.service.emailsignin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.service.support.SharedCounters;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

/** V93 (NFR-93-02, NFR-93-03): the limits of email sign-in. */
class EmailSignInLimiterTest {

    private final AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-12-23T08:00:00Z"));
    private final Clock clock = new Clock() {
        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now.get();
        }
    };
    private final EmailSignInLimiter limiter = new EmailSignInLimiter(clock, SharedCounters.disabled());

    private void later(Duration duration) {
        now.set(now.get().plus(duration));
    }

    @Test
    void threeEmailsPerAddressIn15MinutesAndTenADayWhoeverItBelongsTo() {
        for (int sent = 0; sent < 3; sent++) {
            limiter.request("Someone@Example.com", "10.0.0." + sent);
        }
        assertThatThrownBy(() -> limiter.request("someone@example.com ", "10.0.0.9"))
                .isInstanceOf(TooManyRequestsException.class).hasMessage(EmailSignInLimiter.TOO_MANY_FOR_ADDRESS);
        for (int window = 0; window < 3; window++) {
            later(Duration.ofMinutes(16));
            for (int sent = 0; sent < 3 && window * 3 + sent < 7; sent++) {
                limiter.request("someone@example.com", null);
            }
        }
        later(Duration.ofMinutes(16));
        assertThatThrownBy(() -> limiter.request("someone@example.com", null)).as("ten a day").isInstanceOf(TooManyRequestsException.class);
        later(Duration.ofHours(24));
        limiter.request("someone@example.com", null);
    }

    @Test
    void twentyRequestsAndThirtyCodeChecksPerNetworkIn15Minutes() {
        for (int sent = 0; sent < 20; sent++) {
            limiter.request("person" + sent + "@example.com", "10.1.1.1");
        }
        assertThatThrownBy(() -> limiter.request("other@example.com", "10.1.1.1")).hasMessage(EmailSignInLimiter.TOO_MANY_FROM_NETWORK);
        for (int checked = 0; checked < 30; checked++) {
            limiter.codeCheck("10.1.1.2");
        }
        assertThatThrownBy(() -> limiter.codeCheck("10.1.1.2")).isInstanceOf(TooManyRequestsException.class);
        limiter.codeCheck(null);
        limiter.codeCheck(" ");
    }

    @Test
    void tenWrongCodesStopCodesForADay() {
        for (int wrong = 0; wrong < 9; wrong++) {
            limiter.wrongCode(4L);
        }
        assertThat(limiter.codesLocked(4L)).isFalse();
        limiter.wrongCode(4L);
        assertThat(limiter.codesLocked(4L)).isTrue();
        assertThat(limiter.codesLocked(5L)).isFalse();
        later(Duration.ofHours(24).plusSeconds(1));
        assertThat(limiter.codesLocked(4L)).isFalse();
    }

    @Test
    void redisKeepsTheCountsAndTheLockWhenItIsSetUp() {
        SharedCounters shared = mock(SharedCounters.class);
        when(shared.enabled()).thenReturn(true);
        when(shared.hit(anyString(), any())).thenReturn(new SharedCounters.Hit(10, Duration.ofHours(1)));
        when(shared.remaining("email-sign-in:lock:4")).thenReturn(Optional.of(Duration.ofHours(23)));
        EmailSignInLimiter withRedis = new EmailSignInLimiter(clock, shared);
        withRedis.wrongCode(4L);
        verify(shared).set("email-sign-in:lock:4", Duration.ofHours(24));
        assertThat(withRedis.codesLocked(4L)).isTrue();
        withRedis.codeCheck("10.2.2.2");
    }

    private static SharedCounters.Unavailable unavailable() {
        try {
            SharedCounters.disabled().hit("x", Duration.ofSeconds(1));
        } catch (SharedCounters.Unavailable off) {
            return off;
        }
        throw new IllegalStateException("expected the counters to be off");
    }

    @Test
    void withoutRedisAnsweringTheCountsStayHere() {
        SharedCounters shared = mock(SharedCounters.class);
        when(shared.enabled()).thenReturn(true);
        when(shared.hit(anyString(), any())).thenThrow(unavailable());
        when(shared.remaining(anyString())).thenThrow(unavailable());
        org.mockito.Mockito.doThrow(unavailable()).when(shared).set(anyString(), any());
        EmailSignInLimiter fallback = new EmailSignInLimiter(clock, shared);
        for (int wrong = 0; wrong < 10; wrong++) {
            fallback.wrongCode(7L);
        }
        assertThat(fallback.codesLocked(7L)).isTrue();
        fallback.request("x@example.com", "10.3.3.3");
    }
}
