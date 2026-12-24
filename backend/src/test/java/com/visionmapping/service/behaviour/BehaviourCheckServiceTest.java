package com.visionmapping.service.behaviour;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.dto.request.BehaviourBlockRequest;
import com.visionmapping.dto.request.BehaviourBlockRequest.Mouse;
import com.visionmapping.dto.request.BehaviourBlockRequest.Typing;
import com.visionmapping.dto.response.BehaviourBlockResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.enums.BehaviourResult;
import com.visionmapping.entity.enums.BehaviourScript;
import com.visionmapping.dto.response.BehaviourStatusResponse;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourSessionRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.behaviour.BehaviourSettingsService.Switches;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

/** V92 (FR-92-11, FR-92-32, NFR-92-04, NFR-92-05): what happens to one block. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BehaviourCheckServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");
    private static final Typing TYPING = new Typing(100, 95, 20, 92, 160, 60, 80, 150, 260, 0.04, 0.06);

    @Mock private BehaviourConsentService consent;
    @Mock private BehaviourProfileService profileService;
    @Mock private BehaviourSessions sessions;
    @Mock private BehaviourBlockRepository blocks;
    @Mock private BehaviourWeekCounter weekCounter;
    @Mock private EntityLookup lookup;
    @Mock private BehaviourSettingsService settings;
    @Mock private BehaviourSessionRepository sessionChanges;
    @Mock private StepUpService stepUpService;
    @Mock private SecurityEventService securityEvents;

    private final AppUser person = AppUser.builder().id(7L).build();
    private final AuthSession session = AuthSession.builder().id(3L).build();
    private BehaviourCheckService service;

    @BeforeEach
    void setUp() {
        service = new BehaviourCheckService(consent, profileService, settings, sessions, sessionChanges, blocks, weekCounter,
                stepUpService, securityEvents, lookup, Clock.fixed(NOW, ZoneOffset.UTC));
        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.RECORD));
        when(stepUpService.active()).thenReturn(true);
        when(lookup.currentUser()).thenReturn(person);
        when(sessions.current()).thenReturn(Optional.of(session));
        when(consent.collecting(person)).thenReturn(true);
        when(sessions.mayTeach(person, session)).thenReturn(true);
        when(profileService.record(any(), any(), any(), any(), anyBoolean()))
                .thenReturn(new BehaviourProfileService.Outcome(BehaviourResult.USUAL, false));
    }

    @Test
    void notCollectingOrNoSessionMeansStop() {
        when(consent.collecting(person)).thenReturn(false);
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.STOP);
        when(consent.collecting(person)).thenReturn(true);
        when(sessions.current()).thenReturn(Optional.empty());
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.STOP);
        verify(profileService, never()).record(any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void aBlockIsRecordedWithItsScriptAndWhetherTheSessionMayTeach() {
        assertThat(service.receive(request(new Mouse(200, 0.8, 0.3, 0.85, 4, 110, 400))).next()).isEqualTo("GO_ON");
        verify(profileService).record(eq(person), eq(3L), eq(BehaviourScript.KHMER), any(), eq(true));
        verify(weekCounter, never()).add(any());
    }

    @Test
    void moreThan120BlocksAnHourAreThrownAway() {
        when(blocks.countBySessionIdAndCreatedAtAfter(3L, NOW.minusSeconds(3600))).thenReturn(120L);
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.GO_ON);
        verify(profileService, never()).record(any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void aWarningIsOnlyCountedWhileRecording() {
        when(profileService.record(any(), any(), any(), any(), anyBoolean()))
                .thenReturn(new BehaviourProfileService.Outcome(BehaviourResult.UNUSUAL, true));
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.GO_ON);
        verify(weekCounter).add(BehaviourWeekCounter.Kind.WARNING);
    }

    @Test
    void aFaultIsNoDataAndNeverStopsTheWork() {
        when(profileService.record(any(), any(), any(), any(), anyBoolean())).thenThrow(new IllegalStateException("broken"));
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.GO_ON);
    }

    @Test
    void mouseNumbersAreSentOnlyWhenTheMouseMovedAndClicksOnlyWhenItClicked() {
        assertThat(request(null).numbers()).hasSize(10);
        assertThat(request(new Mouse(0, 0, 0, 0, 0, 0, 0)).numbers()).hasSize(10);
        assertThat(request(new Mouse(50, 0.8, 0.3, 0.85, 0, 0, 0)).numbers()).hasSize(13);
        assertThat(request(new Mouse(50, 0.8, 0.3, 0.85, 2, 100, 300)).numbers()).hasSize(15).containsKey("prePauseMean");
    }

    @Test
    void withAskToVerifyAWarningAsksTheSessionToVerify() {
        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.ASK));
        when(profileService.record(any(), any(), any(), any(), anyBoolean()))
                .thenReturn(new BehaviourProfileService.Outcome(BehaviourResult.UNUSUAL, true));

        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.VERIFY);
        verify(sessionChanges).markRequired(3L, NOW);
        verify(securityEvents).record(SecurityEventType.BEHAVIOUR_VERIFY_ASKED, SecurityOutcome.SUCCESS, "session", 3L, null);
        verify(weekCounter).add(BehaviourWeekCounter.Kind.WARNING);
        verify(weekCounter).add(BehaviourWeekCounter.Kind.VERIFY_ASKED);
    }

    @Test
    void anAskedSessionKeepsBeingAskedAndMeasuresNothingMore() {
        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.ASK));
        session.setBehaviourCheckRequiredAt(NOW.minusSeconds(60));

        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.VERIFY);
        verify(profileService, never()).record(any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void withoutCodesOrRightAfterVerifyingAWarningIsOnlyCounted() {
        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.ASK));
        when(profileService.record(any(), any(), any(), any(), anyBoolean()))
                .thenReturn(new BehaviourProfileService.Outcome(BehaviourResult.UNUSUAL, true));
        when(stepUpService.active()).thenReturn(false);
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.GO_ON);

        when(stepUpService.active()).thenReturn(true);
        session.setBehaviourQuietUntil(NOW.plusSeconds(600));
        assertThat(service.receive(request(null))).isEqualTo(BehaviourBlockResponse.GO_ON);
        verify(sessionChanges, never()).markRequired(any(), any());
        verify(weekCounter, org.mockito.Mockito.times(2)).add(BehaviourWeekCounter.Kind.WARNING);
    }

    @Test
    void verifyingLetsTheSessionGoOnQuietlyAndLearnsFromIt() {
        BehaviourStatusResponse status = new BehaviourStatusResponse(true, true, "READY", 100, null, true, true, false, "v");
        when(consent.status()).thenReturn(status);
        session.setBehaviourCheckRequiredAt(NOW.minusSeconds(60));

        assertThat(service.verify()).isSameAs(status);
        verify(stepUpService).requireFromRequest(StepUpAction.BEHAVIOUR_CHECK);
        verify(sessionChanges).markVerified(3L, NOW, NOW.plus(BehaviourCheckService.QUIET_AFTER_VERIFY));
        verify(profileService).learnFromSession(person, 3L);
        verify(weekCounter).add(BehaviourWeekCounter.Kind.VERIFIED);
    }

    @Test
    void verifyingWhenNotAskedChangesNothing() {
        service.verify();
        verify(sessionChanges, never()).markVerified(any(), any(), any());
        verify(weekCounter, never()).add(any());
    }

    private static BehaviourBlockRequest request(Mouse mouse) {
        return new BehaviourBlockRequest("KHMER", TYPING, mouse);
    }
}
