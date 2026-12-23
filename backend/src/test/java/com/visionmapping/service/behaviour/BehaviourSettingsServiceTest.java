package com.visionmapping.service.behaviour;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.BehaviourAccessUpdateRequest;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.BehaviourWeekCount;
import com.visionmapping.entity.SecuritySettings;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.exception.BusinessRuleException;
import org.springframework.security.access.AccessDeniedException;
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
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

/** V92 (FR-92-01 to FR-92-10, FR-92-39): the switches, who they allow, saving and counts. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BehaviourSettingsServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");

    @Mock private SecuritySettingsRepository repository;
    @Mock private PermissionService permissions;
    @Mock private EntityLookup lookup;
    @Mock private StepUpService stepUpService;
    @Mock private SecurityEventService securityEvents;
    @Mock private RequestRateLimiter rateLimiter;
    @Mock private BehaviourEnrolmentRepository enrolments;
    @Mock private BehaviourBlockRepository blocks;
    @Mock private BehaviourWeekCountRepository weeks;
    @Mock private BehaviourSessionRepository behaviourSessions;

    private BehaviourSettingsService service;
    private SecuritySettings row;
    private final AppUser admin = AppUser.builder().id(7L).fullName("Admin A").role("ADMIN").build();
    private final AppUser coach = AppUser.builder().id(8L).fullName("Coach C").role("COACH").build();
    private final AppUser participant = AppUser.builder().id(9L).fullName("Pat P").role("USER").build();

    @BeforeEach
    void setUp() {
        service = new BehaviourSettingsService(repository, permissions, lookup, stepUpService, securityEvents, rateLimiter,
                enrolments, blocks, weeks, behaviourSessions, Clock.fixed(NOW, ZoneOffset.UTC));
        row = new SecuritySettings();
        row.setId(SecuritySettings.SINGLE_ROW_ID);
        when(repository.findById(SecuritySettings.SINGLE_ROW_ID)).thenReturn(Optional.of(row));
        when(lookup.currentUser()).thenReturn(admin);
        when(permissions.require(admin, Permission.MANAGE_ROLES, BehaviourSettingsService.NOT_ALLOWED)).thenReturn(admin);
        when(permissions.requireAny(eq(admin), anyString(), any(Permission[].class))).thenReturn(admin);
        when(permissions.has(admin, Permission.MANAGE_ROLES)).thenReturn(true);
        when(stepUpService.active()).thenReturn(true);
    }

    @Test
    void everySwitchStartsOffAndOnlyRecords() {
        assertThat(service.switches()).isEqualTo(BehaviourSettingsService.Switches.OFF);
        when(repository.findById(SecuritySettings.SINGLE_ROW_ID)).thenReturn(Optional.empty());
        assertThat(service.switches()).isEqualTo(BehaviourSettingsService.Switches.OFF);
        row.setBehaviourAction(null);
        when(repository.findById(SecuritySettings.SINGLE_ROW_ID)).thenReturn(Optional.of(row));
        assertThat(service.switches().action()).isEqualTo(BehaviourAction.RECORD);
    }

    @Test
    void theSwitchesAllowPeopleAsTheTableSays() {
        var off = new BehaviourSettingsService.Switches(false, true, BehaviourAction.ASK);
        var adminsOnly = new BehaviourSettingsService.Switches(true, false, BehaviourAction.RECORD);
        var everyone = new BehaviourSettingsService.Switches(true, true, BehaviourAction.RECORD);

        // BR-92-1: switch 1 off is nobody, Admins included, whatever switch 2 says.
        assertThat(List.of(admin, coach, participant)).noneMatch(off::allows);
        assertThat(off.whoCanUse()).isEqualTo("NOBODY");
        // BR-92-2, FR-92-03: Admins only; coaches and custom roles are "other users".
        assertThat(adminsOnly.allows(admin)).isTrue();
        assertThat(adminsOnly.allows(coach)).isFalse();
        assertThat(adminsOnly.allows(participant)).isFalse();
        assertThat(adminsOnly.whoCanUse()).isEqualTo("ADMINS");
        assertThat(List.of(admin, coach, participant)).allMatch(everyone::allows);
        assertThat(everyone.whoCanUse()).isEqualTo("EVERYONE_WHO_AGREES");
    }

    @Test
    void savingNeedsTheCodeAfterTheChecksAndLogsOldAndNewValues() {
        when(behaviourSessions.clearAllRequests()).thenReturn(0);

        var answer = service.update(new BehaviourAccessUpdateRequest(true, null, null, "  Trying it with admins  "));

        verify(rateLimiter).check(RequestRateLimiter.Action.USER_ADMIN, "7");
        verify(stepUpService).requireFromRequest(StepUpAction.ADMIN_SECURITY_ACCESS);
        verify(securityEvents).record(SecurityEventType.SECURITY_ACCESS_CHANGED, SecurityOutcome.SUCCESS, "security-settings", null,
                "behaviour check off, other users off, RECORD -> behaviour check on, other users off, RECORD; 0 sessions ended; "
                        + "0 requests to verify removed; reason: Trying it with admins");
        assertThat(row.isBehaviourCheck()).isTrue();
        assertThat(row.getUpdatedBy()).isSameAs(admin);
        assertThat(answer.behaviourCheck()).isTrue();
        assertThat(answer.canChange()).isTrue();
        assertThat(answer.waitingForTest()).isTrue();
    }

    @Test
    void askToVerifyKeepsOpenRequestsAndTurningOffRemovesThem() {
        row.setBehaviourCheck(true);
        service.update(new BehaviourAccessUpdateRequest(null, true, "ASK", "Phase 4 said go for it"));
        verify(behaviourSessions, never()).clearAllRequests();
        assertThat(row.getBehaviourAction()).isEqualTo(BehaviourAction.ASK);
        assertThat(row.isBehaviourForUsers()).isTrue();

        when(behaviourSessions.clearAllRequests()).thenReturn(2);
        service.update(new BehaviourAccessUpdateRequest(false, null, null, "Stopping it for everyone"));
        verify(behaviourSessions).clearAllRequests();
        // Switch 2 keeps its value (FR-92-02).
        assertThat(row.isBehaviourForUsers()).isTrue();
    }

    @Test
    void nothingToChangeIsRefusedBeforeTheCode() {
        assertThatThrownBy(() -> service.update(new BehaviourAccessUpdateRequest(false, false, "RECORD", "No change at all")))
                .isInstanceOf(BusinessRuleException.class).hasMessage("Nothing to change.");
        verify(stepUpService, never()).requireFromRequest(any());
    }

    @Test
    void onlyAnAdminMayChangeIt() {
        when(lookup.currentUser()).thenReturn(coach);
        when(permissions.require(coach, Permission.MANAGE_ROLES, BehaviourSettingsService.NOT_ALLOWED))
                .thenThrow(new AccessDeniedException(BehaviourSettingsService.NOT_ALLOWED));
        assertThatThrownBy(() -> service.update(new BehaviourAccessUpdateRequest(true, null, null, "Coaches cannot do it")))
                .isInstanceOf(AccessDeniedException.class);
        assertThat(row.isBehaviourCheck()).isFalse();
    }

    @Test
    void countsAreForPeopleTheSwitchesAllowAndSmallOnesAreHidden() {
        row.setBehaviourCheck(true);
        when(enrolments.countAgreed(BehaviourConsentService.TEXT_VERSION, false, "ADMIN")).thenReturn(14L);
        when(enrolments.countReady(BehaviourConsentService.TEXT_VERSION, false, "ADMIN")).thenReturn(3L);
        when(blocks.countPeopleWarnedSince(NOW.minusSeconds(7 * 86_400))).thenReturn(0L);
        when(weeks.findByWeekStartGreaterThanEqualOrderByWeekStartDesc(LocalDate.parse("2026-11-02"))).thenReturn(List.of(
                BehaviourWeekCount.builder().weekStart(LocalDate.parse("2026-12-21")).warnings(12).verifyAsked(4).build()));
        when(permissions.has(admin, Permission.MANAGE_ROLES)).thenReturn(false);
        when(stepUpService.active()).thenReturn(false);

        var view = service.view();

        assertThat(view.counts().agreed()).isEqualTo(14L);
        assertThat(view.counts().learning()).isEqualTo(11L);
        assertThat(view.counts().ready()).isNull();
        assertThat(view.counts().warnedLast7Days()).isZero();
        assertThat(view.weeks()).singleElement().satisfies(week -> {
            assertThat(week.warnings()).isEqualTo(12L);
            assertThat(week.verifyAsked()).isNull();
            assertThat(week.verified()).isZero();
        });
        assertThat(view.canChange()).isFalse();
        assertThat(view.verifyAvailable()).isFalse();
        assertThat(view.whoCanUse()).isEqualTo("ADMINS");
    }

    @Test
    void weeksStartOnMonday() {
        assertThat(BehaviourSettingsService.weekStart(LocalDate.parse("2026-12-23"))).isEqualTo(LocalDate.parse("2026-12-21"));
        assertThat(BehaviourSettingsService.weekStart(LocalDate.parse("2026-12-21"))).isEqualTo(LocalDate.parse("2026-12-21"));
        assertThat(BehaviourSettingsService.masked(9)).isNull();
        assertThat(BehaviourSettingsService.masked(10)).isEqualTo(10L);
    }
}
