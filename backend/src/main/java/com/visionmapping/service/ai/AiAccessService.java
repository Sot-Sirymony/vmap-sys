package com.visionmapping.service.ai;

import com.visionmapping.dto.response.AiStatusResponse;
import com.visionmapping.entity.AiConsentEvent;
import com.visionmapping.entity.AiSettings;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.AiConsentAction;
import com.visionmapping.entity.enums.AiOutcome;
import com.visionmapping.exception.AiUnavailableException;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.repository.AiConsentEventRepository;
import com.visionmapping.repository.AiUsageLogRepository;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.service.AiSettingsService;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V9 (AI-NFR-02, AI-NFR-03, AI-NFR-15): whether AI may run for this person
 * now. Every AI feature calls {@link #requireAvailable} first; the checks run
 * in the order a participant can act on them.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class AiAccessService {

    public static final String OK = "OK";
    public static final String OFF = "OFF";
    public static final String BUDGET_REACHED = "BUDGET_REACHED";
    public static final String NO_CONSENT = "NO_CONSENT";
    public static final String DAILY_LIMIT = "DAILY_LIMIT";
    private static final Set<AiOutcome> COUNTED = EnumSet.of(AiOutcome.OK, AiOutcome.CUT_SHORT, AiOutcome.REFUSED);
    /** Coach and admin requests are work for many people, so they do not use the person's own daily limit. */
    public static final Set<String> STAFF_FEATURES = Set.of("COACH_SUMMARY", "COACH_FEEDBACK", "COACH_COHORT",
            "ADMIN_MODULE_DRAFT", "ADMIN_TRANSLATE");
    /** V83 (D-83-7): the assistant's reply after an approval belongs to a message already counted. */
    public static final String ASSISTANT_RESUME_FEATURE = "ASSISTANT_TOOLS_RESUME";
    /** V84 (D-84-7): the later turns of one weekly review with the assistant count as its first message. */
    public static final String ASSISTANT_REVIEW_TURN_FEATURE = "ASSISTANT_REVIEW_TURN";
    /** V90 (FR-90-25): the assistant's words when a batch ends; the person sent no message for them. */
    public static final String ASSISTANT_BATCH_SUMMARY_FEATURE = "ASSISTANT_BATCH_SUMMARY";
    private static final Set<String> UNCOUNTED_FEATURES = java.util.stream.Stream.concat(STAFF_FEATURES.stream(),
            java.util.stream.Stream.of(ASSISTANT_RESUME_FEATURE, ASSISTANT_REVIEW_TURN_FEATURE, ASSISTANT_BATCH_SUMMARY_FEATURE))
            .collect(java.util.stream.Collectors.toUnmodifiableSet());

    private final EntityLookup lookup;
    private final AiSettingsService aiSettingsService;
    private final AiConsentEventRepository consentEventRepository;
    private final AiUsageLogRepository usageLogRepository;
    private final AppUserRepository appUserRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public AiStatusResponse status() {
        AppUser user = lookup.currentUser();
        AiSettings settings = aiSettingsService.current();
        int left = Math.max(0, settings.getDailyMessageLimit() - (int) sentToday(user));
        return new AiStatusResponse(reason(user, settings) == null, statusReason(user, settings),
                user.getAiConsentAt() != null, user.getAiConsentAt(), settings.getDailyMessageLimit(), left,
                List.copyOf(pagesOff(user, settings)),
                // V83 (FR-83-21): the chat is "Assistant" with tools for participants when the admin switch is on;
                // V84 (FR-84-25): only in the chosen cohorts when the admin chose some.
                com.visionmapping.service.ai.assistant.AssistantAudience.on(user, settings));
    }

    public AiStatusResponse setConsent(boolean consent) {
        AppUser user = lookup.currentUser();
        boolean given = user.getAiConsentAt() != null;
        if (consent != given) {
            user.setAiConsentAt(consent ? Instant.now(clock) : null);
            consentEventRepository.save(AiConsentEvent.builder()
                    .user(user)
                    .action(consent ? AiConsentAction.GIVEN : AiConsentAction.WITHDRAWN)
                    .build());
        }
        return status();
    }

    /** Throws the error the participant should see, or returns the API key to use. */
    @Transactional(readOnly = true)
    public String requireAvailable(AppUser user) {
        AiSettings settings = aiSettingsService.current();
        String reason = reason(user, settings);
        if (reason == null) {
            return aiSettingsService.activeApiKey();
        }
        switch (reason) {
            case NO_CONSENT -> throw new BusinessRuleException("Turn on AI consent in Account settings to use the Dream Coach.");
            case DAILY_LIMIT -> throw new TooManyRequestsException("You have used today's AI requests. They reset tomorrow.",
                    secondsUntilTomorrow());
            default -> throw new AiUnavailableException();
        }
    }

    /**
     * V83 (D-83-8): coaches get no assistant tools; they work for many people. Admins
     * get them on their own plan, like participants; the tools never reach anyone else's.
     */
    public static boolean assistantRole(AppUser user) {
        return !com.visionmapping.entity.enums.UserRole.COACH.name().equals(user.getRole());
    }

    /** An admin, who has the assistant tools whenever they are on, whatever cohorts the admin chose. */
    public static boolean admin(AppUser user) {
        return com.visionmapping.entity.enums.UserRole.ADMIN.name().equals(user.getRole());
    }

    /**
     * V83 (D-83-7): the checks for the assistant's reply after an approval. The
     * person's message was already counted, so the daily limit does not stop it.
     */
    @Transactional(readOnly = true)
    public String requireAvailableToResume(AppUser user) {
        String reason = reason(user, aiSettingsService.current());
        if (reason == null || DAILY_LIMIT.equals(reason)) {
            return aiSettingsService.activeApiKey();
        }
        if (NO_CONSENT.equals(reason)) {
            throw new BusinessRuleException("Turn on AI consent in Account settings to use the Dream Coach.");
        }
        throw new AiUnavailableException();
    }

    /**
     * V15 (AH-FR-57): the same checks for one of the page assistant's pages,
     * after the page's own switch for everyone and for the person's cohort.
     */
    @Transactional(readOnly = true)
    public String requireAvailable(AppUser user, String page) {
        if (pagesOff(user, aiSettingsService.current()).contains(page)) {
            throw new BusinessRuleException("AI help is switched off on this page. The program's own help still works.");
        }
        return requireAvailable(user);
    }

    /** V84 (FR-84-20): whether AI help is switched off on this page, for everyone or for the person's cohort. */
    @Transactional(readOnly = true)
    public boolean pageOff(AppUser user, String page) {
        return pagesOff(user, aiSettingsService.current()).contains(page);
    }

    private java.util.Set<String> pagesOff(AppUser user, AiSettings settings) {
        java.util.Set<String> off = new java.util.TreeSet<>(com.visionmapping.service.PageSwitches.split(settings.getPagesOff()));
        appUserRepository.findCohortPagesOff(user.getId()).ifPresent(stored -> off.addAll(com.visionmapping.service.PageSwitches.split(stored)));
        return off;
    }

    /** V10 (SEC-06-02): the Retry-After for the daily limit. */
    private long secondsUntilTomorrow() {
        Instant tomorrow = LocalDate.now(clock).plusDays(1).atStartOfDay(clock.getZone()).toInstant();
        return Math.max(1, java.time.Duration.between(Instant.now(clock), tomorrow).toSeconds());
    }

    public BigDecimal spendThisMonth() {
        return usageLogRepository.totalCostSince(monthStart());
    }

    public Instant monthStart() {
        return LocalDate.now(clock).withDayOfMonth(1).atStartOfDay(clock.getZone()).toInstant();
    }

    private String statusReason(AppUser user, AiSettings settings) {
        String reason = reason(user, settings);
        return reason == null ? OK : reason;
    }

    @Nullable
    private String reason(AppUser user, AiSettings settings) {
        if (!settings.isEnabled() || aiSettingsService.activeApiKey() == null
                || appUserRepository.existsByIdAndCohort_ArchivedFalseAndCohort_AiEnabledFalse(user.getId())) {
            return OFF;
        }
        if (spendThisMonth().compareTo(settings.getMonthlyBudgetUsd()) >= 0) {
            return BUDGET_REACHED;
        }
        if (user.getAiConsentAt() == null) {
            return NO_CONSENT;
        }
        if (sentToday(user) >= settings.getDailyMessageLimit()) {
            return DAILY_LIMIT;
        }
        return null;
    }

    /**
     * AI requests that reached Claude today, from any feature: chat, goal and
     * plan builders, plan check. Failed requests and crisis answers (which
     * never call Claude) do not count.
     */
    private long sentToday(AppUser user) {
        Instant dayStart = LocalDate.now(clock).atStartOfDay(clock.getZone()).toInstant();
        return usageLogRepository.countByUser_IdAndCreatedAtGreaterThanEqualAndOutcomeInAndFeatureNotIn(
                user.getId(), dayStart, COUNTED, UNCOUNTED_FEATURES);
    }

    /**
     * For the coach co-pilot (Phase 8): AI must be on and inside the budget,
     * and a participant's data goes to Claude only with that participant's
     * own AI consent (AI-NFR-03). The coach's daily limit does not apply.
     */
    @Transactional(readOnly = true)
    public String requireAvailableForStaff(AppUser participant) {
        AiSettings settings = aiSettingsService.current();
        String apiKey = aiSettingsService.activeApiKey();
        if (!settings.isEnabled() || apiKey == null || spendThisMonth().compareTo(settings.getMonthlyBudgetUsd()) >= 0) {
            throw new AiUnavailableException();
        }
        if (participant != null && appUserRepository.existsByIdAndCohort_ArchivedFalseAndCohort_AiEnabledFalse(participant.getId())) {
            throw new BusinessRuleException("AI is switched off for this participant's cohort.");
        }
        if (participant != null && participant.getAiConsentAt() == null) {
            throw new BusinessRuleException("This participant has not turned on AI consent, so AI cannot read their plan.");
        }
        return apiKey;
    }

    /** The API key when AI may run for this person now, empty otherwise. Never throws. */
    @Transactional(readOnly = true)
    public Optional<String> availableKey(AppUser user) {
        return reason(user, aiSettingsService.current()) == null
                ? Optional.ofNullable(aiSettingsService.activeApiKey()) : Optional.empty();
    }
}
