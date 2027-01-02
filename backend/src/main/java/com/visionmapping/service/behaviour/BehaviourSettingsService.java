package com.visionmapping.service.behaviour;

import com.visionmapping.dto.request.BehaviourAccessUpdateRequest;
import com.visionmapping.dto.response.BehaviourAccessResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.BehaviourWeekCount;
import com.visionmapping.entity.SecuritySettings;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourEnrolmentRepository;
import com.visionmapping.repository.BehaviourSessionRepository;
import com.visionmapping.repository.BehaviourWeekCountRepository;
import com.visionmapping.repository.SecuritySettingsRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.service.support.SecuritySettingsReader;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V92 (BRD V92.0.0, FR-92-01 to FR-92-10): the two switches of the behaviour
 * check and "When it looks unusual", on the Security access page.
 *
 * <p>Read from the database on every request (FR-92-10, BO-92-1). Only Admins
 * change them (FR-92-08, gated on "Manage roles"), with a reason and a fresh
 * "Verify it's you" code, and one SECURITY_ACCESS_CHANGED log line (FR-92-07).
 * Turning a switch off ends no session (FR-92-09).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class BehaviourSettingsService {

    static final String NOT_ALLOWED = "Only an admin can see or change the behaviour check.";
    /**
     * FR-92-05, D-92-6: true once the phase 4 result is recorded in BRD V92 with a
     * "go". Until then the card marks "Ask to verify" as waiting for the test.
     */
    static final boolean PHASE_4_GO = false;
    /** FR-92-39: counts of people below this show as "fewer than 10". */
    static final int SMALLEST_COUNT = 10;
    static final int WEEKS_SHOWN = 8;
    private static final String ADMIN = UserRole.ADMIN.name();

    private final SecuritySettingsRepository repository;
    private final PermissionService permissions;
    private final EntityLookup lookup;
    private final StepUpService stepUpService;
    private final SecurityEventService securityEvents;
    private final RequestRateLimiter rateLimiter;
    private final BehaviourEnrolmentRepository enrolments;
    private final BehaviourBlockRepository blocks;
    private final BehaviourWeekCountRepository weeks;
    private final BehaviourSessionRepository behaviourSessions;
    private final Clock clock;

    /** The switches as they are now; a missing row means everything off. */
    @Transactional(readOnly = true)
    public Switches switches() {
        return SecuritySettingsReader.read(repository)
                .map(row -> new Switches(row.isBehaviourCheck(), row.isBehaviourForUsers(),
                        row.getBehaviourAction() == null ? BehaviourAction.RECORD : row.getBehaviourAction()))
                .orElse(Switches.OFF);
    }

    /** FR-92-04, FR-92-39: Admins, and read-only for roles with "View security log" (FR-92-08). */
    @Transactional(readOnly = true)
    public BehaviourAccessResponse view() {
        AppUser actor = permissions.requireAny(lookup.currentUser(), NOT_ALLOWED, Permission.MANAGE_ROLES,
                Permission.VIEW_SECURITY_LOG);
        Switches current = switches();
        String version = BehaviourConsentService.TEXT_VERSION;
        long agreed = enrolments.countAgreed(version, current.forUsers(), ADMIN);
        long ready = enrolments.countReady(version, current.forUsers(), ADMIN);
        long warned = blocks.countPeopleWarnedSince(clock.instant().minus(Duration.ofDays(7)));
        var counts = new BehaviourAccessResponse.Counts(masked(agreed), masked(agreed - ready), masked(ready), masked(warned));
        LocalDate thisWeek = weekStart(LocalDate.now(clock.withZone(ZoneOffset.UTC)));
        var shown = weeks.findByWeekStartGreaterThanEqualOrderByWeekStartDesc(thisWeek.minusWeeks(WEEKS_SHOWN - 1L)).stream()
                .map(BehaviourSettingsService::week)
                .toList();
        return new BehaviourAccessResponse(current.check(), current.forUsers(), current.action().name(), current.whoCanUse(),
                permissions.has(actor, Permission.MANAGE_ROLES), !PHASE_4_GO, stepUpService.active(), counts, shown);
    }

    /**
     * FR-92-07. Every refusal comes before the "Verify it's you" check, so a
     * refused change does not use the code (as in V24).
     */
    public BehaviourAccessResponse update(BehaviourAccessUpdateRequest request) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, NOT_ALLOWED);
        rateLimiter.check(RequestRateLimiter.Action.USER_ADMIN, String.valueOf(actor.getId()));
        SecuritySettings row = repository.findById(SecuritySettings.SINGLE_ROW_ID)
                .orElseThrow(() -> new IllegalStateException("security_settings has no row; run migration V92"));
        Switches before = switches();
        Switches after = new Switches(
                request.behaviourCheck() == null ? before.check() : request.behaviourCheck(),
                request.forUsers() == null ? before.forUsers() : request.forUsers(),
                request.action() == null ? before.action() : BehaviourAction.valueOf(request.action()));
        if (after.equals(before)) {
            throw new BusinessRuleException("Nothing to change.");
        }
        stepUpService.requireFromRequest(StepUpAction.ADMIN_SECURITY_ACCESS);

        row.setBehaviourCheck(after.check());
        row.setBehaviourForUsers(after.forUsers());
        row.setBehaviourAction(after.action());
        row.setUpdatedBy(actor);
        repository.saveAndFlush(row);
        // FR-92-09: no session ends; open requests to verify go once the check is off or only records.
        int cleared = !after.check() || after.action() == BehaviourAction.RECORD ? behaviourSessions.clearAllRequests() : 0;
        securityEvents.record(SecurityEventType.SECURITY_ACCESS_CHANGED, SecurityOutcome.SUCCESS, "security-settings", null,
                before.describe() + " -> " + after.describe() + "; 0 sessions ended; " + cleared + " requests to verify removed"
                        + "; reason: " + request.reason().trim());
        return view();
    }

    /** FR-92-39: null for 1 to 9, so a small group cannot be picked out. */
    @Nullable
    static Long masked(long count) {
        return count > 0 && count < SMALLEST_COUNT ? null : count;
    }

    static LocalDate weekStart(LocalDate day) {
        return day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    private static BehaviourAccessResponse.Week week(BehaviourWeekCount row) {
        return new BehaviourAccessResponse.Week(row.getWeekStart(), masked(row.getWarnings()), masked(row.getVerifyAsked()),
                masked(row.getVerified()), masked(row.getFailed()));
    }

    /**
     * Switch 1, switch 2 and "When it looks unusual" (FR-92-01, FR-92-02, FR-92-05).
     */
    public record Switches(boolean check, boolean forUsers, BehaviourAction action) {

        public static final Switches OFF = new Switches(false, false, BehaviourAction.RECORD);

        /** BR-92-1 to BR-92-2, FR-92-13: may this person use the check (before their own consent)? */
        public boolean allows(AppUser user) {
            return check && (forUsers || user.hasRole(UserRole.ADMIN));
        }

        /** FR-92-04. */
        public String whoCanUse() {
            if (!check) {
                return "NOBODY";
            }
            return forUsers ? "EVERYONE_WHO_AGREES" : "ADMINS";
        }

        String describe() {
            return "behaviour check " + (check ? "on" : "off") + ", other users " + (forUsers ? "on" : "off") + ", " + action;
        }
    }
}
