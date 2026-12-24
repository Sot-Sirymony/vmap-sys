package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V92 (FR-92-01 to FR-92-06, FR-92-39): the behaviour check switches for the
 * Security access page, and counts only: never a person's profile, numbers or
 * result. A count of people from 1 to 9 is sent as null ("fewer than 10").
 *
 * @param whoCanUse         NOBODY, ADMINS or EVERYONE_WHO_AGREES (FR-92-04)
 * @param canChange         Admins only (FR-92-08)
 * @param waitingForTest    true until the phase 4 result is recorded in the BRD (FR-92-05, D-92-6)
 * @param verifyAvailable   "Verify it's you" codes can be sent; without them a warning is only recorded (FR-92-37)
 */
public record BehaviourAccessResponse(
        boolean behaviourCheck,
        boolean forUsers,
        String action,
        String whoCanUse,
        boolean canChange,
        boolean waitingForTest,
        boolean verifyAvailable,
        Counts counts,
        List<Week> weeks) {

    public BehaviourAccessResponse {
        weeks = Copies.list(weeks);
    }

    /**
     * FR-92-04: people the switches allow who agreed, still learning, ready, and
     * people with a warning in the last 7 days. Null means fewer than 10.
     */
    public record Counts(@Nullable Long agreed, @Nullable Long learning, @Nullable Long ready, @Nullable Long warnedLast7Days) {
    }

    /** FR-92-39: one week from Monday. Null means fewer than 10. */
    public record Week(LocalDate weekStart, @Nullable Long warnings, @Nullable Long verifyAsked, @Nullable Long verified,
                       @Nullable Long failed) {
    }
}
