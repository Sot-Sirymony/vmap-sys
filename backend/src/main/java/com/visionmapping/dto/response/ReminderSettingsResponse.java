package com.visionmapping.dto.response;

/**
 * emailConfigured lets the page say plainly when turning this on would send nothing.
 * reminderEmail is the chosen address or null; sendsTo is where mail actually goes.
 * V19 (RM-FR-49): reportReminder is NONE, WEEKLY or MONTHLY; reportReminderDay is the weekday
 * of a weekly one (1 = Monday to 7 = Sunday), else null.
 */
public record ReminderSettingsResponse(
        boolean enabled,
        String timeZone,
        boolean emailConfigured,
        int sendHour,
        String reminderEmail,
        String sendsTo,
        String reportReminder,
        Integer reportReminderDay,
        // V32 (D-32-11).
        boolean streamlineNudges,
        // V66 (GS-FR-34): each off by default; eveningHour is when the evening one goes.
        boolean morning,
        boolean evening,
        boolean weeklyReview,
        int eveningHour,
        // V67 (GW-FR-13): the user's morning hour (the evening one is eveningHour above), and the server defaults.
        int morningHour,
        int defaultMorningHour,
        int defaultEveningHour,
        // V68 (GM-FR-12): the Monday "Plan your week" reminder, off by default.
        boolean planWeek) {
}
