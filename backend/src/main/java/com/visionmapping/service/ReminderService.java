package com.visionmapping.service;

import com.visionmapping.dto.request.LanguageRequest;
import com.visionmapping.dto.request.ReminderSettingsRequest;
import com.visionmapping.dto.response.ReminderSettingsResponse;
import com.visionmapping.dto.response.ReminderSettingsResponse.TestResult;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderPlace;
import com.visionmapping.entity.enums.ReportReminder;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.service.reminder.ReminderCounts;
import com.visionmapping.service.reminder.ReminderHistory;
import com.visionmapping.service.reminder.ReminderHours;
import com.visionmapping.service.reminder.TestReminder;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpCodes;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.util.UserScope;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Arrays;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** FR-77: a person's reminder settings. V87 moved the sending to {@code service.reminder}. */
@Service
@Transactional
@RequiredArgsConstructor
public class ReminderService {

    /** V118 (FR-118-28). */
    static final int LONGEST_PAUSE_DAYS = 31;

    private final UserScope userScope;
    private final AppUserRepository appUserRepository;
    private final ReminderMailer reminderMailer;
    private final StepUpService stepUpService;
    private final AccountNotices accountNotices;
    private final ReminderHours hours;
    private final TestReminder testReminder;
    private final ReminderCounts reminderCounts;
    private final ReminderHistory history;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ReminderSettingsResponse settings() {
        return toResponse(userScope.currentUser(), null);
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
        if (request.timeZone() != null && !GrowthClock.isKnownZone(request.timeZone())) {
            throw new BusinessRuleException(TimeZoneService.UNKNOWN);
        }
        // V87 (FR-87-25): changing these settings is being here, so new reminders do not start inside a quiet spell.
        user.setLastTodayVisitAt(Instant.now(clock));
        user.setReminderQuiet(false);
        user.setReminderRestartOn(null);
        boolean before = user.isAnyReminderOn();
        user.setRemindersEnabled(request.enabled());
        // V111 (FR-111-05): older clients send the browser's zone with every switch; it never replaces the saved one.
        if (user.getTimeZone() == null && request.timeZone() != null) {
            user.setTimeZone(request.timeZone());
        }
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
        if (request.place() != null) {
            user.setReminderPlace(ReminderPlace.valueOf(request.place()));
        }
        if (request.showTitles() != null) {
            user.setReminderShowTitles(request.showTitles());
        }
        if (request.pausedUntil() != null) {
            LocalDate today = LocalDate.now(clock.withZone(user.zoneOr(ZoneOffset.UTC)));
            if (request.pausedUntil().isAfter(today.plusDays(LONGEST_PAUSE_DAYS))) {
                throw new BusinessRuleException("Reminders can be paused for at most 31 days.");
            }
            user.setRemindersPausedUntil(request.pausedUntil().isAfter(today) ? request.pausedUntil() : null);
        }
        appUserRepository.save(user);
        if (before && !user.isAnyReminderOn()) {
            reminderCounts.turnedOff(user, user.getReminderPlace().email() ? ReminderChannel.EMAIL : ReminderChannel.PUSH);
        }
        return toResponse(user, null);
    }

    /** V87 (FR-87-01): the language chosen in the app; reminders are written in it. */
    public void saveLanguage(LanguageRequest request) {
        AppUser user = userScope.currentUser();
        if (!request.onlyIfNone() || user.getLanguage() == null) {
            appUserRepository.saveLanguage(user.getId(), request.language());
        }
    }

    /** Lets the user confirm delivery now instead of waiting for the next morning. No transaction, because it waits for the answer. */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ReminderSettingsResponse sendTest() {
        AppUser user = userScope.currentUser();
        if (!user.getReminderPlace().device() && !reminderMailer.isConfigured()) {
            throw new BusinessRuleException("No email server is set up yet, so a test email cannot be sent.");
        }
        return toResponse(user, testReminder.send(user));
    }

    private ReminderSettingsResponse toResponse(AppUser user, @Nullable TestResult test) {
        return new ReminderSettingsResponse(user.isRemindersEnabled(), user.getReminderTimeZone(), reminderMailer.isConfigured(),
                hours.getDefaultMorning(), user.getReminderEmail(), user.remindersGoTo(), user.getReportReminder().name(), user.getReportReminderDay(),
                user.isStreamlineNudgesEnabled(), user.isReminderMorning(), user.isReminderEvening(), user.isReminderWeeklyReview(),
                hours.evening(user), hours.morning(user), hours.getDefaultMorning(), hours.getDefaultEvening(), user.isReminderPlanWeek(),
                user.getReminderPlace().name(), user.isReminderShowTitles(), test, history.last(user),
                user.remindersPausedOn(LocalDate.now(clock.withZone(user.zoneOr(ZoneOffset.UTC)))) ? user.getRemindersPausedUntil() : null);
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
