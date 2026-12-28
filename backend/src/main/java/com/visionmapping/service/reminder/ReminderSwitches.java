package com.visionmapping.service.reminder;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReminderMessageKind;
import com.visionmapping.entity.enums.ReportReminder;

/** V87 (FR-87-10): all of a person's reminder switches together, so one press turns them off and Undo puts them back. */
record ReminderSwitches(boolean daily, boolean morning, boolean evening, boolean weeklyReview, boolean planWeek,
        ReportReminder report, int reportDay) {

    private static final ReminderSwitches OFF = new ReminderSwitches(false, false, false, false, false, ReportReminder.NONE, 0);

    static ReminderSwitches of(AppUser user) {
        return new ReminderSwitches(user.isRemindersEnabled(), user.isReminderMorning(), user.isReminderEvening(),
                user.isReminderWeeklyReview(), user.isReminderPlanWeek(), user.getReportReminder(),
                user.getReportReminderDay() == null ? 0 : user.getReportReminderDay());
    }

    static ReminderSwitches off() {
        return OFF;
    }

    /** FR-87-25: only reminders that come every day rest in a quiet spell. One for a weekday or a report was asked for that day. */
    boolean everyDay() {
        return daily || morning || evening;
    }

    /** V118 (FR-118-27): without one kind of message. A report the person asked for is a kind of its own, so it stays with the morning off. */
    ReminderSwitches without(ReminderMessageKind kind) {
        return switch (kind) {
            case MORNING -> new ReminderSwitches(false, false, evening, false, false, report, reportDay);
            case EVENING -> new ReminderSwitches(daily, morning, false, weeklyReview, planWeek, report, reportDay);
            case REPORT -> new ReminderSwitches(daily, morning, evening, weeklyReview, planWeek, ReportReminder.NONE, 0);
        };
    }

    boolean isOff() {
        return !daily && !morning && !evening && !weeklyReview && !planWeek && report == ReportReminder.NONE;
    }

    void applyTo(AppUser user) {
        user.setRemindersEnabled(daily);
        user.setReminderMorning(morning);
        user.setReminderEvening(evening);
        user.setReminderWeeklyReview(weeklyReview);
        user.setReminderPlanWeek(planWeek);
        user.setReportReminder(report);
        user.setReportReminderDay(reportDay == 0 ? null : reportDay);
    }

    String saved() {
        return String.join(",", String.valueOf(daily), String.valueOf(morning), String.valueOf(evening), String.valueOf(weeklyReview),
                String.valueOf(planWeek), report.name(), String.valueOf(reportDay));
    }

    static ReminderSwitches read(String saved) {
        String[] part = saved.split(",");
        return new ReminderSwitches(Boolean.parseBoolean(part[0]), Boolean.parseBoolean(part[1]), Boolean.parseBoolean(part[2]),
                Boolean.parseBoolean(part[3]), Boolean.parseBoolean(part[4]), ReportReminder.valueOf(part[5]), Integer.parseInt(part[6]));
    }
}
