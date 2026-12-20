package com.visionmapping.service;

import com.visionmapping.dto.request.ReminderSettingsRequest;
import com.visionmapping.dto.response.DailyPlanResponse.Item;
import com.visionmapping.dto.response.ReminderSettingsResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReportReminder;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.ai.AiReminderService;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.report.ReportReminders;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpCodes;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.util.UserScope;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * FR-77: one opt-in email a day, at most, covering due work, the weekly review
 * and a long quiet spell. A day with nothing to say sends nothing.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ReminderService {

    private static final int MAX_LISTED_ITEMS = 10;

    private final UserScope userScope;
    private final AppUserRepository appUserRepository;
    private final DailyPlanService dailyPlanService;
    private final ReminderMailer reminderMailer;
    private final ActivityService activityService;
    private final AiReminderService aiReminderService;
    private final StepUpService stepUpService;
    private final AccountNotices accountNotices;
    private final ReviewRhythmService reviewRhythms;
    private final StreamlineReminders streamlineReminders;
    private final StreamlineNudges streamlineNudges;
    private final com.visionmapping.repository.DailyEntryRepository dailyEntryRepository;
    private final DailyLogService dailyLogService;

    @Value("${app.reminders.send-hour:8}")
    private int sendHour;

    /** V66 (GS-FR-34): the hour the evening reflection reminder goes, in the user's time zone. */
    @Value("${app.reminders.evening-hour:19}")
    private int eveningHour;

    @Value("${app.reminders.inactive-after-days:3}")
    private int inactiveAfterDays;

    @Value("${app.reminders.today-url:}")
    private String todayUrl;

    @Value("${app.reminders.week-plan-url:}")
    private String weekPlanUrl;

    /** V19 (RM-FR-49): optional link to the Reports page in the report reminder. */
    @Value("${app.reminders.reports-url:}")
    private String reportsUrl;

    @Transactional(readOnly = true)
    public ReminderSettingsResponse settings() {
        return toResponse(userScope.currentUser());
    }

    /**
     * V20 SV-FR-04: a different reminder address needs the account check
     * (stepUp: a code to the account email, or the verified window) and, unless
     * it is being cleared, a code sent to the new address (confirm), so reminders
     * only ever go to an address the person controls (SV-FR-05). Other settings
     * need no code.
     */
    public ReminderSettingsResponse updateSettings(ReminderSettingsRequest request) {
        AppUser user = userScope.currentUser();
        try {
            ZoneId.of(request.timeZone());
        } catch (DateTimeException exception) {
            throw new BusinessRuleException("That time zone was not recognized.");
        }
        user.setRemindersEnabled(request.enabled());
        user.setReminderTimeZone(request.timeZone());
        String reminderEmail = request.reminderEmail() == null ? "" : request.reminderEmail().trim();
        if (!reminderEmail.isEmpty() && !looksLikeEmail(reminderEmail)) {
            throw new BusinessRuleException("That reminder email address does not look right.");
        }
        String previous = user.getReminderEmail();
        boolean addressChanges = !reminderEmail.equalsIgnoreCase(previous == null ? "" : previous);
        if (addressChanges) {
            stepUpService.requireFromRequest(StepUpAction.CHANGE_REMINDER_EMAIL);
            if (!reminderEmail.isEmpty()) {
                stepUpService.requireForAddressFromRequest(StepUpAction.CONFIRM_REMINDER_EMAIL, reminderEmail);
            }
            // SV-FR-28, SV-FR-29: the account email and the old reminder address hear about it.
            accountNotices.changed(AccountNotice.Kind.REMINDER_EMAIL_CHANGED, user, previous,
                    reminderEmail.isEmpty() ? "your login email" : StepUpCodes.mask(reminderEmail));
        }
        user.setReminderEmail(reminderEmail.isEmpty() ? null : reminderEmail);
        if (request.reportReminder() != null) {
            ReportReminder cadence = ReportReminder.valueOf(request.reportReminder());
            if (cadence == ReportReminder.WEEKLY && request.reportReminderDay() == null) {
                throw new BusinessRuleException("Choose the weekday for your weekly report reminder.");
            }
            user.setReportReminder(cadence);
            user.setReportReminderDay(cadence == ReportReminder.WEEKLY ? request.reportReminderDay() : null);
        }
        if (request.streamlineNudges() != null) {
            user.setStreamlineNudgesEnabled(request.streamlineNudges());
        }
        if (request.morning() != null) {
            user.setReminderMorning(request.morning());
        }
        if (request.evening() != null) {
            user.setReminderEvening(request.evening());
        }
        if (request.weeklyReview() != null) {
            user.setReminderWeeklyReview(request.weeklyReview());
        }
        if (request.morningHour() != null) {
            user.setReminderMorningHour(request.morningHour());
        }
        if (request.eveningHour() != null) {
            user.setReminderEveningHour(request.eveningHour());
        }
        if (request.planWeek() != null) {
            user.setReminderPlanWeek(request.planWeek());
        }
        appUserRepository.save(user);
        return toResponse(user);
    }

    /** Lets the user confirm delivery now instead of waiting for the next morning. */
    @Transactional(readOnly = true)
    public ReminderSettingsResponse sendTest() {
        AppUser user = userScope.currentUser();
        if (!reminderMailer.isConfigured()) {
            throw new BusinessRuleException("No email server is set up yet, so a test email cannot be sent.");
        }
        reminderMailer.send(sendsTo(user), "This is a test from Vision Mapping. Your daily reminders will arrive at this address.");
        return toResponse(user);
    }

    private ReminderSettingsResponse toResponse(AppUser user) {
        return new ReminderSettingsResponse(user.isRemindersEnabled(), user.getReminderTimeZone(), reminderMailer.isConfigured(),
                sendHour, user.getReminderEmail(), sendsTo(user), user.getReportReminder().name(), user.getReportReminderDay(),
                user.isStreamlineNudgesEnabled(), user.isReminderMorning(), user.isReminderEvening(), user.isReminderWeeklyReview(),
                eveningHourOf(user), morningHourOf(user), sendHour, eveningHour, user.isReminderPlanWeek());
    }

    /** V67 (GW-FR-13, D-67-7): the user's own hour, or the server default. */
    private int morningHourOf(AppUser user) {
        return user.getReminderMorningHour() == null ? sendHour : user.getReminderMorningHour();
    }

    private int eveningHourOf(AppUser user) {
        return user.getReminderEveningHour() == null ? eveningHour : user.getReminderEveningHour();
    }

    private static String sendsTo(AppUser user) {
        return user.getReminderEmail() != null ? user.getReminderEmail() : user.getEmail();
    }

    /** Called by the job once per user, so one user's failure stays theirs. */
    public void remindIfDue(Long userId, Instant now) {
        AppUser user = appUserRepository.findById(userId).orElse(null);
        if (user == null || (!user.isRemindersEnabled() && user.getReportReminder() == ReportReminder.NONE && !hasGrowthReminder(user))
                || user.getReminderTimeZone() == null) {
            return;
        }
        ZonedDateTime local = now.atZone(ZoneId.of(user.getReminderTimeZone()));
        LocalDate today = local.toLocalDate();
        // BR-67-7: each reminder at most once a day, at or after its hour; a later hour change sends no second one.
        if (user.isReminderEvening() && local.getHour() >= eveningHourOf(user) && !today.equals(user.getLastEveningReminderOn())) {
            sendEvening(user, today);
        }
        // V68 (GM-FR-12, BR-67-7): Mondays at the morning hour, at most once.
        if (user.isReminderPlanWeek() && today.getDayOfWeek() == java.time.DayOfWeek.MONDAY
                && local.getHour() >= morningHourOf(user) && !today.equals(user.getLastPlanWeekReminderOn())) {
            sendPlanWeek(user, today);
        }
        if (local.getHour() < morningHourOf(user) || today.equals(user.getLastReminderOn())) {
            return;
        }
        user.setLastReminderOn(today);
        String body = composeBody(user, today, now);
        if (body != null) {
            reminderMailer.send(sendsTo(user), body);
        }
    }

    private static boolean hasGrowthReminder(AppUser user) {
        return user.isReminderMorning() || user.isReminderEvening() || user.isReminderWeeklyReview() || user.isReminderPlanWeek();
    }

    /** V68 (GM-FR-12): "Plan your week", with a link to This week's plan when the site address is known. */
    private void sendPlanWeek(AppUser user, LocalDate today) {
        user.setLastPlanWeekReminderOn(today);
        List<String> lines = new ArrayList<>(List.of("Hello " + user.getFullName() + ",", "", "Choose the tasks you will do this week."));
        String link = weekPlanLink();
        if (!link.isBlank()) {
            lines.add("");
            lines.add("Open this week's plan: " + link);
        }
        lines.add("");
        lines.add("You can turn this reminder off under Account in the app.");
        reminderMailer.send(sendsTo(user), "Plan your week", String.join("\n", lines));
    }

    private String weekPlanLink() {
        if (!weekPlanUrl.isBlank()) {
            return weekPlanUrl;
        }
        if (todayUrl.isBlank()) {
            return "";
        }
        try {
            java.net.URI today = java.net.URI.create(todayUrl);
            return today.getScheme() == null || today.getAuthority() == null ? ""
                    : today.getScheme() + "://" + today.getAuthority() + "/tasks?view=week";
        } catch (IllegalArgumentException badUrl) {
            return "";
        }
    }

    /** V66 (GS-FR-34, GS-FR-13): the evening reflection, only while today's is not written yet. */
    private void sendEvening(AppUser user, LocalDate today) {
        user.setLastEveningReminderOn(today);
        boolean reflected = dailyEntryRepository.findByUser_IdAndEntryDate(user.getId(), today)
                .map(entry -> entry.getApplied() != null).orElse(false);
        if (reflected) {
            return;
        }
        reminderMailer.send(sendsTo(user), String.join("\n",
                "Hello " + user.getFullName() + ",",
                "",
                "Evening reflection: did you apply today's verse? Pick Yes, Partly or No in your Daily Log and write one lesson.",
                "",
                "You can turn this reminder off under Account in the app."));
    }

    /**
     * The daily parts only when daily reminders are on; the V19 report
     * reminder (RM-FR-49) on its own day, whether or not they are.
     */
    @Nullable
    private String composeBody(AppUser user, LocalDate today, Instant now) {
        boolean daily = user.isRemindersEnabled();
        List<Item> items = daily ? dailyPlanService.itemsFor(user.getId(), today) : List.of();
        boolean reviewDue = daily && dailyPlanService.weeklyReviewDueFor(user.getId(), today);
        boolean inactive = daily && isInactive(user, now);
        boolean reportDue = today.equals(ReportReminders.lastDue(user.getReportReminder(), user.getReportReminderDay(), today));
        // V31 v1 step 3 (DC-FR-50, D-31-9): reviews a dream's rhythm makes due, only for people who turned reminders on.
        List<com.visionmapping.dto.response.AiPlanResponses.DueReview> dreamReviews = daily
                ? reviewRhythms.dueFor(user.getId(), today) : List.of();
        // V32 (D-32-9, D-32-11): Streamline "Remind me" items due today, and the week's Streamline nudge.
        List<com.visionmapping.dto.response.DailyPlanResponse.StreamlineReminder> reminders = daily
                ? streamlineReminders.dueFor(user.getId(), today) : List.of();
        java.util.Optional<com.visionmapping.dto.response.StreamlineResponses.Candidate> nudge = daily
                ? streamlineNudges.nudgeFor(user.getId(), today) : java.util.Optional.empty();
        // V66 (GS-FR-34): the Daily Log morning and the Sunday weekly review, each only when switched on.
        boolean morning = user.isReminderMorning();
        boolean weeklyReview = user.isReminderWeeklyReview() && today.getDayOfWeek() == java.time.DayOfWeek.SUNDAY;
        if (items.isEmpty() && !reviewDue && !inactive && !reportDue && dreamReviews.isEmpty() && reminders.isEmpty() && nudge.isEmpty()
                && !morning && !weeklyReview) {
            return null;
        }
        List<String> lines = new ArrayList<>();
        lines.add("Hello " + user.getFullName() + ",");
        lines.add("");
        if (!items.isEmpty()) {
            lines.add(items.size() == 1 ? "1 item is due today or overdue:" : items.size() + " items are due today or overdue:");
            items.stream().limit(MAX_LISTED_ITEMS).forEach(item -> lines.add(
                    "- %s (%s)%s".formatted(item.title(), item.dueDate(), item.overdue() ? " OVERDUE" : "")));
            if (items.size() > MAX_LISTED_ITEMS) {
                lines.add("- and %d more".formatted(items.size() - MAX_LISTED_ITEMS));
            }
            lines.add("");
        }
        if (!reminders.isEmpty()) {
            lines.add("You asked to be reminded about:");
            reminders.stream().limit(MAX_LISTED_ITEMS).forEach(reminder -> lines.add("- %s %s".formatted(reminder.code(), reminder.title())));
            lines.add("");
        }
        if (morning) {
            // V67 (GW-FR-15): with the wisdom tools hidden, the morning reminder points to Today instead.
            lines.add(user.isHideWisdom()
                    ? "Today: choose your top 3 and take your next dream step."
                    : "Daily Log: read Proverbs %d, save your verse of the day and choose one action.".formatted(today.getDayOfMonth()));
            // V69 (Q-69-3): the Next dream step, as one line, when there is one.
            com.visionmapping.dto.response.GrowthResponses.StepRef step = dailyLogService.nextDreamStepFor(user.getId(), today);
            if (step != null) {
                lines.add("Next dream step: %s %s.".formatted(step.code(), step.title()));
            }
        }
        if (weeklyReview) {
            lines.add("Your weekly review is open: look back on the week, pick its top verse and choose next week's focus.");
        }
        if (reviewDue) {
            lines.add("Your weekly review is due.");
        }
        nudge.ifPresent(candidate -> lines.add("Streamline suggestion: %s %s. %s. Streamline it?"
                .formatted(candidate.code(), candidate.title(), candidate.detail())));
        dreamReviews.stream().limit(MAX_LISTED_ITEMS).forEach(review -> lines.add(
                "A %s review of \"%s\" is due.".formatted(review.reviewType().toLowerCase(), review.dreamTitle())));
        if (inactive) {
            lines.add("You have not updated anything for %d days or more. One small step counts.".formatted(inactiveAfterDays));
        }
        if (reportDue) {
            lines.add(user.getReportReminder() == ReportReminder.WEEKLY
                    ? "It is time to prepare your weekly report." : "It is time to prepare your monthly report.");
            if (!reportsUrl.isBlank()) {
                lines.add("Open your reports: " + reportsUrl);
            }
        }
        // AI-FR-15: only when the admin has switched it on and the participant consented.
        if (daily) {
            aiReminderService.encouragement(user).ifPresent(line -> {
                lines.add("");
                lines.add(line);
            });
        }
        if (daily && !todayUrl.isBlank()) {
            lines.add("");
            lines.add("Open your day: " + todayUrl);
        }
        lines.add("");
        lines.add("You can turn these reminders off under Account in the app.");
        return String.join("\n", lines);
    }

    private boolean isInactive(AppUser user, Instant now) {
        return activityService.lastActivity(user).isBefore(now.minus(inactiveAfterDays, ChronoUnit.DAYS));
    }

    /**
     * One @ with something before it, and after it a domain of at least two
     * parts split by dots, none empty; no spaces anywhere. Checked in plain
     * code rather than a regular expression, so long input cannot make it slow
     * or overflow the stack.
     */
    public static boolean looksLikeEmail(String value) {
        int at = value.indexOf('@');
        if (at <= 0 || at != value.lastIndexOf('@') || value.chars().anyMatch(Character::isWhitespace)) {
            return false;
        }
        String[] parts = value.substring(at + 1).split("\\.", -1);
        return parts.length >= 2 && Arrays.stream(parts).noneMatch(String::isEmpty);
    }
}
