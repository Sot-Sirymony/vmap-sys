package com.visionmapping.config;

import com.visionmapping.security.AppUserPrincipal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Objects;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * V111 (FR-111-01, BR-111-1): the same instant as the server's clock, in the time
 * zone of the signed-in person, so {@code LocalDate.now(personClock)} is that
 * person's day. With nobody signed in (a job) it is the server's day: a job
 * that works for one person reads {@code GrowthClock.today(clock, user)}.
 */
public final class PersonClock extends Clock {

    private final Clock server;

    public PersonClock(Clock server) {
        this.server = Objects.requireNonNull(server, "server");
    }

    @Override
    public ZoneId getZone() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof AppUserPrincipal principal
                && principal.getZone() != null ? principal.getZone() : server.getZone();
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return server.withZone(zone);
    }

    @Override
    public Instant instant() {
        return server.instant();
    }
}
