package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;

/**
 * V67 (GW-FR-14, D-67-4, BR-67-4): Growth metrics, anonymous figures only. No
 * record here holds a name, email, id or entry of any user.
 */
public final class GrowthMetricsResponses {

    private GrowthMetricsResponses() {
    }

    /**
     * One figure. value is null when tooFew (fewer than 10 users in its base) or when there is nothing to measure.
     * unit is PERCENT, MINUTES, COUNT or POINTS; atMost says the target is a ceiling (routine time) rather than a floor.
     */
    public record Metric(String key, Double value, String unit, Double target, boolean atMost, Boolean met, boolean tooFew,
            int base) {
    }

    public record Section(String key, List<Metric> metrics) {
        public Section {
            metrics = Copies.list(metrics);
        }
    }

    /** month is YYYY-MM (UTC). sections are Wisdom, Mentoring, Dream conversion, then Shared. */
    /** stageHistorySince (V68 GM-FR-11): users who signed up before it are left out of Partner agreed. */
    /** V87 (FR-87-32): one week on one channel (EMAIL or PUSH). A null figure means too few users. */
    public record ReminderWeek(java.time.LocalDate week, String channel, Integer sent, Integer used, Integer cameBack, Integer turnedOff,
            // V118 (BO-118-5): people who chose fewer kinds or a pause instead.
            Integer less, Integer paused) {
    }

    public record Report(String month, Instant updatedAt, int activeUsers, List<Section> sections, java.time.LocalDate stageHistorySince,
            List<ReminderWeek> reminders) {
        public Report {
            sections = Copies.list(sections);
            reminders = Copies.list(reminders);
        }
    }
}
