package com.visionmapping.support;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicReference;

/** V111: a server clock on UTC that a test sets to any moment, and that keeps the moment in every other zone. */
public final class TravelClock extends Clock {

    private final AtomicReference<Instant> now;
    private final ZoneId zone;

    public TravelClock(Instant now) {
        this(new AtomicReference<>(now), ZoneOffset.UTC);
    }

    private TravelClock(AtomicReference<Instant> now, ZoneId zone) {
        this.now = now;
        this.zone = zone;
    }

    /** It is this time of day in that place. */
    public void setTo(LocalDateTime there, String place) {
        now.set(there.atZone(ZoneId.of(place)).toInstant());
    }

    @Override
    public ZoneId getZone() {
        return zone;
    }

    @Override
    public Clock withZone(ZoneId other) {
        return new TravelClock(now, other);
    }

    @Override
    public Instant instant() {
        return now.get();
    }
}
