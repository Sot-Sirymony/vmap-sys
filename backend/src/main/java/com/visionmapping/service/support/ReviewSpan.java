package com.visionmapping.service.support;

import com.visionmapping.entity.Review;
import com.visionmapping.entity.enums.ReviewType;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

/**
 * V108 (FR-108-03, FR-108-10): the time a review is about, both days inside it:
 * Monday to Sunday of its week, its calendar month or quarter, or its day.
 */
public record ReviewSpan(ReviewType type, LocalDate start, LocalDate end) {

    public static ReviewSpan of(Review review) {
        LocalDate day = review.getReviewDate().toLocalDate();
        return switch (review.getReviewType()) {
            case WEEKLY -> {
                LocalDate monday = review.getWeekStart() != null ? review.getWeekStart() : GrowthClock.weekStart(day);
                yield new ReviewSpan(ReviewType.WEEKLY, monday, monday.plusDays(6));
            }
            case MONTHLY -> new ReviewSpan(ReviewType.MONTHLY, day.withDayOfMonth(1), day.with(TemporalAdjusters.lastDayOfMonth()));
            case QUARTERLY -> {
                LocalDate first = day.withDayOfMonth(1).minusMonths((day.getMonthValue() - 1) % 3);
                yield new ReviewSpan(ReviewType.QUARTERLY, first, first.plusMonths(3).minusDays(1));
            }
            case DAILY -> new ReviewSpan(ReviewType.DAILY, day, day);
        };
    }

    /** "Weekly review, 2026-12-21 to 2026-12-27", for files and assistants; the app writes its own words. */
    public String words() {
        String name = type.name().charAt(0) + type.name().substring(1).toLowerCase(java.util.Locale.ROOT) + " review, ";
        return name + (start.equals(end) ? start.toString() : start + " to " + end);
    }
}
