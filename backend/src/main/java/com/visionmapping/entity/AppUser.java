package com.visionmapping.entity;

import com.visionmapping.entity.enums.AccentColor;
import com.visionmapping.entity.enums.BackgroundTone;
import com.visionmapping.entity.enums.FontFamily;
import com.visionmapping.entity.enums.InterfaceStyle;
import com.visionmapping.entity.enums.InterfaceStyleSource;
import com.visionmapping.entity.enums.FontSize;
import com.visionmapping.entity.enums.ReminderPlace;
import com.visionmapping.entity.enums.ThemeMode;
import com.visionmapping.entity.enums.ThemePreset;
import com.visionmapping.entity.enums.UiDensity;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.entity.enums.WorkStyleArchetype;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.jspecify.annotations.Nullable;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "app_users")
public class AppUser extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    /**
     * V23 (D-23-2): the key of the person's role in {@code roles}: a built-in one
     * ({@link UserRole}) or a custom one. What the role allows lives in
     * {@code role_permissions} (PermissionService), never in this name.
     */
    @Column(nullable = false, length = 40)
    private String role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private UserStatus status;

    // FR-77: daily reminders, off until the user turns them on.
    @Column(name = "reminders_enabled", nullable = false)
    private boolean remindersEnabled;

    @Column(name = "reminder_time_zone", length = 60)
    private String reminderTimeZone;

    @Column(name = "last_reminder_on")
    private LocalDate lastReminderOn;

    /** Where reminders go; null sends them to the login email. */
    @Column(name = "reminder_email")
    private String reminderEmail;

    /** V19 (RM-FR-49): the report reminder, off by default. */
    @Enumerated(EnumType.STRING)
    @Column(name = "report_reminder", nullable = false, length = 10)
    @Builder.Default
    private com.visionmapping.entity.enums.ReportReminder reportReminder = com.visionmapping.entity.enums.ReportReminder.NONE;

    /** V19 (RM-FR-49): the weekday of a weekly report reminder, 1 = Monday to 7 = Sunday. */
    @Column(name = "report_reminder_day")
    private Integer reportReminderDay;

    /** V32 (D-32-11): the weekly Streamline nudge in the reminder email and on the Dashboard. */
    @Column(name = "streamline_nudges_enabled", nullable = false)
    @Builder.Default
    private boolean streamlineNudgesEnabled = true;

    // V9 (D-7): the cohort this person joined with its code, if any.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cohort_id")
    private Cohort cohort;

    /** V11 (PB-FR-16): hours a week for plan work, from the participant's last answer; null until given. */
    @Column(name = "plan_hours_per_week", precision = 5, scale = 1)
    private java.math.BigDecimal planHoursPerWeek;

    /** V76 (FR-76-34): the days they work on their plans, such as MON,TUE; null means Monday to Friday. */
    @Column(name = "plan_work_days", length = 27)
    private String planWorkDays;

    /** V55 (FR-55-12): Today blocks the user hid, as a comma list (CHECK_IN, HABITS, ALSO_TODAY, WEEK, WHY; V71 adds DAILY_LOG). */
    @Column(name = "today_hidden_blocks", length = 120)
    private String todayHiddenBlocks;

    /**
     * V55 (FR-55-13): when on, / after sign-in opens Today. V71 (Q-71-01): on
     * for accounts created from V71; existing rows keep the value they had.
     */
    @Column(name = "start_on_today", nullable = false)
    @Builder.Default
    private boolean startOnToday = true;

    /** V66 (BR-01), V111 (BR-111-1): the person's time zone. It decides which day it is everywhere. */
    @Column(name = "time_zone", length = 60)
    private String timeZone;

    /** V87 (FR-87-01): the language the person last chose in the app, en or km; null reads as English. */
    @Column(name = "language", length = 2)
    private String language;

    /** V87 (FR-87-25): when the person last opened Today. */
    @Column(name = "last_today_visit_at")
    private Instant lastTodayVisitAt;

    /** V87 (FR-87-25): the daily and evening reminders rest while this is on. */
    @Column(name = "reminder_quiet", nullable = false)
    @Builder.Default
    private boolean reminderQuiet = false;

    /** V87 (FR-87-28): the first day of reminders after a quiet spell. */
    @Column(name = "reminder_restart_on")
    private LocalDate reminderRestartOn;

    /** V118 (FR-118-28): the day the reminders start again after a pause; it stays after that day and then means nothing. */
    @Column(name = "reminders_paused_until")
    private LocalDate remindersPausedUntil;

    /** V87 (FR-87-20): where reminders go. */
    @Enumerated(EnumType.STRING)
    @Column(name = "reminder_channel", nullable = false, length = 10)
    @Builder.Default
    private ReminderPlace reminderPlace = ReminderPlace.EMAIL;

    /** V87 (FR-87-21, D-87-4): off, so a notification shows counts only. */
    @Column(name = "reminder_show_titles", nullable = false)
    @Builder.Default
    private boolean reminderShowTitles = false;

    /** V66 (GS-FR-34): separate reminders, each off by default. */
    @Column(name = "reminder_morning", nullable = false)
    @Builder.Default
    private boolean reminderMorning = false;

    @Column(name = "reminder_evening", nullable = false)
    @Builder.Default
    private boolean reminderEvening = false;

    @Column(name = "reminder_weekly_review", nullable = false)
    @Builder.Default
    private boolean reminderWeeklyReview = false;

    /** V66 (GS-FR-34): the day the evening reminder was last sent. */
    @Column(name = "last_evening_reminder_on")
    private LocalDate lastEveningReminderOn;

    /** V67 (GW-FR-13, D-67-7): the morning and evening reminder hours, 0 to 23; null = the server default. */
    @Column(name = "reminder_morning_hour")
    private Integer reminderMorningHour;

    @Column(name = "reminder_evening_hour")
    private Integer reminderEveningHour;

    /** V67 (GW-FR-15, D-67-8): Hide the wisdom tools. */
    @Column(name = "hide_wisdom", nullable = false)
    @Builder.Default
    private boolean hideWisdom = false;

    /** V77 (FR-77-12, D-77-4): the sidebar choices as JSON text; null means the default sidebar. */
    @Column(name = "sidebar_preferences", columnDefinition = "TEXT")
    private String sidebarPreferences;

    /** V126.1: the sidebar shows as icons on computer screens; null means never chosen. */
    @Column(name = "sidebar_hidden")
    private Boolean sidebarHidden;

    /** V68 (GM-FR-12): the Monday "Plan your week" reminder, off by default. */
    @Column(name = "reminder_plan_week", nullable = false)
    @Builder.Default
    private boolean reminderPlanWeek = false;

    /** V68 (GM-FR-12, BR-67-7): the day the plan-your-week reminder was last sent. */
    @Column(name = "last_plan_week_reminder_on")
    private LocalDate lastPlanWeekReminderOn;

    // V9 (D-8): fear and attitude journals stay private from the coach until shared.
    @Builder.Default
    @Column(name = "share_journals_with_coach", nullable = false)
    private boolean shareJournalsWithCoach = false;

    // V14 (GA-FR-25, D-14-3): false for an account created with Google, whose
    // password hash is a random secret nobody knows, until a password is set.
    @Builder.Default
    @Column(name = "password_set", nullable = false)
    private boolean passwordSet = true;

    // V21 (TF-FR-32, D-21-2): the set-up-by date for admins and coaches; null
    // when two-factor sign-in is not required.
    @Column(name = "two_factor_due_at")
    private Instant twoFactorDueAt;

    // V23 (UM-FR-19): who created the account (null: self sign-up or Google), and
    // the last role change and block. Plain ids; the security log keeps the detail.
    @Column(name = "created_by_id")
    private Long createdById;

    @Column(name = "role_changed_at")
    private Instant roleChangedAt;

    @Column(name = "role_changed_by_id")
    private Long roleChangedById;

    @Column(name = "blocked_at")
    private Instant blockedAt;

    @Column(name = "blocked_by_id")
    private Long blockedById;

    /** V23 (UM-FR-17): when a session last opened for this account. */
    @Column(name = "last_sign_in_at")
    private Instant lastSignInAt;

    /** V93 (FR-93-33): when the account's address was first proven; null until then. */
    @Column(name = "email_proven_at")
    private Instant emailProvenAt;

    // V9 (AI-NFR-03): when this person consented to AI reading their data; null means no consent.
    @Column(name = "ai_consent_at")
    private Instant aiConsentAt;

    // FR-39.6: appearance preferences live on the account so a chosen look
    // follows the user across browsers and devices. Every field is non-null
    // with the same default as the frontend. V127: a new account starts in
    // Light, whatever the device is set to. The
    // @Builder.Default values matter: AuthService creates users through the
    // builder, and without them a new user would be saved with nulls against
    // NOT NULL columns.

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "theme_preset", nullable = false, length = 40)
    private ThemePreset themePreset = ThemePreset.FLUENT_LIGHT;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "theme_mode", nullable = false, length = 20)
    private ThemeMode themeMode = ThemeMode.LIGHT;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "theme_accent", nullable = false, length = 20)
    private AccentColor themeAccent = AccentColor.BLUE;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "ui_density", nullable = false, length = 20)
    private UiDensity uiDensity = UiDensity.COMFORTABLE;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "font_size", nullable = false, length = 20)
    private FontSize fontSize = FontSize.MEDIUM;

    /**
     * FR-42: the typeface. V77.1 (D-77.1-5, migration V159): Nunito Sans,
     * DESIGN.md's face, is the default; SYSTEM stays a choice in Appearance.
     */
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "font_family", nullable = false, length = 20)
    private FontFamily fontFamily = FontFamily.NUNITO_SANS;

    /**
     * FR-40: which surface set the app paints. NEUTRAL is defined as the values
     * that shipped before FR-40, so this defaulting is a no-op for existing users.
     */
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "background_tone", nullable = false, length = 20)
    private BackgroundTone backgroundTone = BackgroundTone.NEUTRAL;

    /**
     * FR-48: the shape and weight of the app's surfaces and chrome. MODERN is the
     * only default (BRD 26 D-26-7, migration V93); accounts that already held
     * CLASSIC keep it (Q-26-1).
     */
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "interface_style", nullable = false, length = 20)
    private InterfaceStyle interfaceStyle = InterfaceStyle.MODERN;

    /** BRD 26 D-26-7: whether the style above was picked by the user. */
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "interface_style_source", nullable = false, length = 10)
    private InterfaceStyleSource interfaceStyleSource = InterfaceStyleSource.DEFAULT;

    /** FR-39.3: composes with light and dark rather than replacing either. */
    @Builder.Default
    @Column(name = "high_contrast", nullable = false)
    private boolean highContrast = false;

    /**
     * FR-39.4: asks for less motion than the OS preference, never more — the OS
     * {@code prefers-reduced-motion} setting still applies on its own (BR-19).
     */
    @Builder.Default
    @Column(name = "reduce_motion", nullable = false)
    private boolean reduceMotion = false;

    /** BRD 102.3 (FR-102.3-06): Liquid Glass — Premium with opaque surfaces instead of glass. */
    @Builder.Default
    @Column(name = "solid_surfaces", nullable = false)
    private boolean solidSurfaces = false;

    /** BRD V146: the settings of the Serenity theme; null until the person saves them. */
    @Convert(converter = SerenitySettingsConverter.class)
    @Column(name = "serenity_settings", length = 600)
    private SerenitySettings serenitySettings;

    // FR-49.2: a one-time, retakeable work-style self-assessment. All six
    // fields are nullable together — a user who never takes it has no
    // profile at all, not a half-filled one. Diagnostic metadata only
    // (BR-38): never blocks saving a user, partner, or Ideal Partner Profile.
    @Enumerated(EnumType.STRING)
    @Column(name = "work_style_dominant", length = 20)
    private WorkStyleArchetype workStyleDominant;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_style_secondary", length = 20)
    private WorkStyleArchetype workStyleSecondary;

    @Column(name = "work_style_pace_fast_score")
    private Integer workStylePaceFastScore;

    @Column(name = "work_style_pace_deliberate_score")
    private Integer workStylePaceDeliberateScore;

    @Column(name = "work_style_focus_task_score")
    private Integer workStyleFocusTaskScore;

    @Column(name = "work_style_focus_people_score")
    private Integer workStyleFocusPeopleScore;

    // V15 (AH-FR-76): other AI helpers may use the dominant and secondary style only while this is on.
    @Builder.Default
    @Column(name = "ai_use_work_style", nullable = false)
    private boolean aiUseWorkStyle = false;

    /** V91: the random account id given to the person's passkeys; never the email or the real id. Empty until the first. */
    @Column(name = "passkey_handle", length = 100)
    private String passkeyHandle;

    /** V23: set a role by its key (built-in or custom). */
    public void setRole(String roleKey) {
        this.role = roleKey;
    }

    /** V23: set a built-in role. */
    public void setRole(UserRole builtIn) {
        this.role = builtIn.name();
    }

    /** V23: whether the person has this built-in role (custom roles never match). */
    public boolean hasRole(UserRole builtIn) {
        return builtIn.name().equals(role);
    }

    /** V23: lets code and tests name a built-in role while building an account. */
    public static class AppUserBuilder {
        public AppUserBuilder role(UserRole builtIn) {
            this.role = builtIn.name();
            return this;
        }

        public AppUserBuilder role(String roleKey) {
            this.role = roleKey;
            return this;
        }
    }

    /** V118 (FR-118-28): a pause stops every kind, also the report. */
    public boolean remindersPausedOn(LocalDate day) {
        return remindersPausedUntil != null && day.isBefore(remindersPausedUntil);
    }

    /** V87 (FR-87-23): true while at least one reminder is on. */
    public boolean isAnyReminderOn() {
        return remindersEnabled || reminderMorning || reminderEvening || reminderWeeklyReview || reminderPlanWeek
                || reportReminder != com.visionmapping.entity.enums.ReportReminder.NONE;
    }

    /**
     * V111 (FR-111-01): one time zone for the person. The reminder zone follows it,
     * so older clients and the reminder job go on reading the same value.
     */
    public void setTimeZone(String zone) {
        this.timeZone = zone;
        this.reminderTimeZone = zone;
    }

    /** V111: kept for older callers; it is the same one zone. */
    public void setReminderTimeZone(String zone) {
        setTimeZone(zone);
    }

    /** The person's time zone, or the fallback when none is saved or Java does not know it. */
    @Nullable
    public ZoneId zoneOr(@Nullable ZoneId fallback) {
        String saved = timeZone != null && !timeZone.isBlank() ? timeZone : reminderTimeZone;
        if (saved == null || saved.isBlank()) {
            return fallback;
        }
        try {
            return ZoneId.of(saved);
        } catch (DateTimeException unknown) {
            return fallback;
        }
    }

    /** Where this person's reminder emails go: the address they chose, or their login email. */
    public String remindersGoTo() {
        return reminderEmail != null ? reminderEmail : email;
    }
}
