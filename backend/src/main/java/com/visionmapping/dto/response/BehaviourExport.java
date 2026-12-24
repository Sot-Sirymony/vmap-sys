package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * V92 (FR-92-26): the behaviour check in the account export: the person's
 * choice, the consent history, the state and dates of each profile, and its
 * averages and spreads. Blocks are not part of it: they are kept 14 days and
 * hold the same kind of numbers.
 */
public record BehaviourExport(
        boolean agreed,
        @Nullable String textVersion,
        @Nullable Instant agreedAt,
        @Nullable Instant pausedUntil,
        List<ConsentEvent> consentHistory,
        List<Profile> profiles) {

    public BehaviourExport {
        consentHistory = Copies.list(consentHistory);
        profiles = Copies.list(profiles);
    }

    public record ConsentEvent(String action, String textVersion, Instant at) {
    }

    /** One profile; numbers are milliseconds, pixels per millisecond or shares, never a key or a position. */
    public record Profile(String script, String device, String state, int blocks, int days, Instant createdAt,
                          Instant updatedAt, Map<String, Average> numbers) {

        public Profile {
            numbers = Copies.map(numbers);
        }
    }

    public record Average(long count, double average, double spread) {
    }
}
