package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;

/** FR-67: everything the Today page shows, in one request. */
public record DailyPlanResponse(
        LocalDate date,
        List<Item> items,
        AttitudeCheckInResponse attitude,
        List<HabitResponse> habits,
        boolean weeklyReviewDue,
        LocalDate lastWeeklyReviewDate,
        long undatedStepCount,
        // V32 (D-32-9, SF-FR-12): Streamline "Remind me" items due today.
        List<StreamlineReminder> streamlineReminders,
        // V52 (FR-52-04, FR-52-22): items split into late (oldest first) and due on the date (most important first).
        List<Item> late,
        List<Item> dueToday,
        // V52: steps and tasks completed on the date, earliest first.
        List<Item> doneToday,
        // V52 (FR-52-16): the first open item due after the date, or null.
        Item nextDue,
        // V52 (FR-52-18): the date's Daily review, or null while the day is not closed.
        Long dailyReviewId
) {

    public DailyPlanResponse {
        items = Copies.list(items);
        habits = Copies.list(habits);
        streamlineReminders = Copies.list(streamlineReminders);
        late = Copies.list(late);
        dueToday = Copies.list(dueToday);
        doneToday = Copies.list(doneToday);
    }

    /** V32 (D-32-9): one Streamline "Remind me" item due today. */
    public record StreamlineReminder(Kind kind, Long id, String code, String title,
                                     com.visionmapping.entity.enums.RepeatCadence cadence) {
    }


    public enum Kind {
        STEP,
        TASK
    }

    public record Item(
            Kind kind,
            Long id,
            String code,
            String title,
            String owner,
            Priority priority,
            LocalDate dueDate,
            WorkStatus status,
            boolean overdue,
            Long dreamId,
            String dreamTitle,
            // V52 (FR-52-06): what Undo puts back after a tick.
            java.math.BigDecimal progressPercent
    ) {
    }
}
