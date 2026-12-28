package com.visionmapping.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/**
 * A blank or missing reminderEmail sends reminders to the login email; the service trims and checks it.
 * V19 (RM-FR-49): reportReminder (NONE, WEEKLY or MONTHLY) and reportReminderDay (1 = Monday to 7 =
 * Sunday, weekly only) are optional; left out, the report reminder stays as it was.
 */
public record ReminderSettingsRequest(
        boolean enabled,
        // V111 (FR-111-05): used only by a person who has no time zone yet; /account/time-zone changes it.
        @Nullable @Size(max = 60) String timeZone,
        @Size(max = 255) String reminderEmail,
        @Pattern(regexp = "NONE|WEEKLY|MONTHLY") String reportReminder,
        @Min(1) @Max(7) Integer reportReminderDay,
        // V32 (D-32-11): the weekly Streamline nudge; left out keeps it.
        Boolean streamlineNudges,
        // V66 (GS-FR-34): morning, evening and weekly review reminders; each left out keeps it.
        Boolean morning,
        Boolean evening,
        Boolean weeklyReview,
        // V67 (GW-FR-13, D-67-7): the user's own hours, 0 to 23; left out keeps them.
        @Min(0) @Max(23) Integer morningHour,
        @Min(0) @Max(23) Integer eveningHour,
        // V68 (GM-FR-12): the Monday "Plan your week" reminder; left out keeps it.
        Boolean planWeek,
        // V87 (FR-87-20, FR-87-21): where reminders go, and whether a notification may show a title; left out keeps them.
        @Pattern(regexp = "EMAIL|DEVICE|BOTH") String place,
        Boolean showTitles,
        // V118 (FR-118-28): the day the reminders start again, at most 31 days ahead; today or earlier ends a pause; left out keeps it.
        @Nullable LocalDate pausedUntil) {

    /** The settings before V68, with the plan-your-week reminder left as it was. */
    public ReminderSettingsRequest(boolean enabled, String timeZone, String reminderEmail, String reportReminder,
            Integer reportReminderDay, Boolean streamlineNudges, Boolean morning, Boolean evening, Boolean weeklyReview,
            Integer morningHour, Integer eveningHour) {
        this(enabled, timeZone, reminderEmail, reportReminder, reportReminderDay, streamlineNudges, morning, evening,
                weeklyReview, morningHour, eveningHour, null, null, null, null);
    }

    /** The settings before V19, with the report reminder left as it was. */
    public ReminderSettingsRequest(boolean enabled, String timeZone, String reminderEmail) {
        this(enabled, timeZone, reminderEmail, null, null, null);
    }

    /** The settings before V66, with the growth reminders left as they were. */
    public ReminderSettingsRequest(boolean enabled, String timeZone, String reminderEmail, String reportReminder,
            Integer reportReminderDay, Boolean streamlineNudges) {
        this(enabled, timeZone, reminderEmail, reportReminder, reportReminderDay, streamlineNudges, null, null, null);
    }

    /** The settings before V67, with the reminder hours left as they were. */
    public ReminderSettingsRequest(boolean enabled, String timeZone, String reminderEmail, String reportReminder,
            Integer reportReminderDay, Boolean streamlineNudges, Boolean morning, Boolean evening, Boolean weeklyReview) {
        this(enabled, timeZone, reminderEmail, reportReminder, reportReminderDay, streamlineNudges, morning, evening,
                weeklyReview, null, null);
    }
}
