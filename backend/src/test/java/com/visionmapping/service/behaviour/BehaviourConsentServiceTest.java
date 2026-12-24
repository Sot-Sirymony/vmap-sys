package com.visionmapping.service.behaviour;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.BehaviourConsentEvent;
import com.visionmapping.entity.BehaviourEnrolment;
import com.visionmapping.entity.BehaviourProfile;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.entity.enums.BehaviourConsentAction;
import com.visionmapping.entity.enums.BehaviourProfileState;
import com.visionmapping.entity.enums.BehaviourScript;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourConsentEventRepository;
import com.visionmapping.repository.BehaviourEnrolmentRepository;
import com.visionmapping.repository.BehaviourProfileRepository;
import com.visionmapping.repository.BehaviourSessionRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.behaviour.BehaviourNumbers.Running;
import com.visionmapping.service.behaviour.BehaviourSettingsService.Switches;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.SecretCipher;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

/** V92 (D-92-4, FR-92-10 to FR-92-19, FR-92-26): each person's own choice. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BehaviourConsentServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");
    private static final Switches ADMINS_ONLY = new Switches(true, false, BehaviourAction.RECORD);

    @Mock private BehaviourSettingsService settings;
    @Mock private BehaviourEnrolmentRepository enrolments;
    @Mock private BehaviourConsentEventRepository events;
    @Mock private BehaviourProfileRepository profiles;
    @Mock private BehaviourBlockRepository blocks;
    @Mock private BehaviourSessionRepository behaviourSessions;
    @Mock private BehaviourSessions sessions;
    @Mock private EntityLookup lookup;
    @Mock private SecurityEventService securityEvents;

    private final SecretCipher cipher = new SecretCipher("a-test-key-that-is-long-enough-1234567890", "jwt-secret");
    private BehaviourConsentService service;
    private final AppUser admin = AppUser.builder().id(7L).fullName("Admin A").role("ADMIN").build();
    private final AppUser participant = AppUser.builder().id(9L).fullName("Pat P").role("USER").build();

    @BeforeEach
    void setUp() {
        service = new BehaviourConsentService(settings, enrolments, events, profiles, blocks, behaviourSessions, sessions, lookup,
                securityEvents, cipher, Clock.fixed(NOW, ZoneOffset.UTC));
        when(settings.switches()).thenReturn(ADMINS_ONLY);
        when(lookup.currentUser()).thenReturn(admin);
        when(enrolments.findByUser_Id(any())).thenReturn(Optional.empty());
        when(profiles.findByUser_IdOrderByIdAsc(any())).thenReturn(List.of());
        when(sessions.current()).thenReturn(Optional.empty());
    }

    @Test
    void nobodyIsMeasuredBeforeTheyAgree() {
        var status = service.status();
        assertThat(status.visible()).isTrue();
        assertThat(status.state()).isEqualTo("OFF");
        assertThat(status.collect()).isFalse();
        assertThat(service.allowed(admin)).isFalse();
        assertThat(service.collecting(admin)).isFalse();

        // A participant while switch 2 is off sees no card at all (FR-92-14).
        when(lookup.currentUser()).thenReturn(participant);
        assertThat(service.status().visible()).isFalse();
        assertThatThrownBy(() -> service.agree()).isInstanceOf(StateConflictException.class)
                .hasMessage(BehaviourConsentService.NOT_AVAILABLE);
        verify(events, never()).save(any());
    }

    @Test
    void agreeingRecordsTheVersionTheEventAndTheLogLine() {
        when(enrolments.save(any())).thenAnswer(invocation -> {
            BehaviourEnrolment saved = invocation.getArgument(0);
            when(enrolments.findByUser_Id(7L)).thenReturn(Optional.of(saved));
            return saved;
        });

        var status = service.agree();

        ArgumentCaptor<BehaviourConsentEvent> event = ArgumentCaptor.forClass(BehaviourConsentEvent.class);
        verify(events).save(event.capture());
        assertThat(event.getValue().getAction()).isEqualTo(BehaviourConsentAction.GIVEN);
        assertThat(event.getValue().getTextVersion()).isEqualTo(BehaviourConsentService.TEXT_VERSION);
        verify(securityEvents).record(SecurityEventType.BEHAVIOUR_CONSENT_GIVEN, SecurityOutcome.SUCCESS, "behaviour-check", null,
                "text " + BehaviourConsentService.TEXT_VERSION);
        assertThat(status.state()).isEqualTo("LEARNING");
        assertThat(status.collect()).isTrue();
        assertThat(service.allowed(admin)).isTrue();

        // Agreeing again changes nothing.
        service.agree();
        verify(events).save(any());
    }

    @Test
    void aChangedTextAsksAgain() {
        agreed(BehaviourEnrolment.builder().user(admin).agreed(true).textVersion("91.0.0-old").build());
        assertThat(service.status().state()).isEqualTo("OFF");
        assertThat(service.allowed(admin)).isFalse();
        assertThatThrownBy(() -> service.pause()).isInstanceOf(BusinessRuleException.class)
                .hasMessage(BehaviourConsentService.TURN_ON_FIRST);
    }

    @Test
    void statesInWords() {
        BehaviourEnrolment enrolment = agreed(current());
        BehaviourProfile learning = profile(BehaviourProfileState.LEARNING, 4, 1);
        when(profiles.findByUser_IdOrderByIdAsc(7L)).thenReturn(List.of(learning));
        var status = service.status();
        assertThat(status.state()).isEqualTo("LEARNING");
        assertThat(status.learningPercent()).isEqualTo(33);

        when(profiles.findByUser_IdOrderByIdAsc(7L)).thenReturn(List.of(learning, profile(BehaviourProfileState.READY, 12, 3)));
        assertThat(service.status().state()).isEqualTo("READY");
        assertThat(service.status().learningPercent()).isEqualTo(100);

        enrolment.setPausedUntil(NOW.plusSeconds(60));
        var paused = service.status();
        assertThat(paused.state()).isEqualTo("PAUSED");
        assertThat(paused.pausedUntil()).isEqualTo(NOW.plusSeconds(60));
        assertThat(paused.collect()).isFalse();
        assertThat(service.collecting(admin)).isFalse();
        assertThat(service.allowed(admin)).isTrue();

        // FR-92-13: the switches change; the saved data keeps the card visible.
        when(settings.switches()).thenReturn(Switches.OFF);
        var off = service.status();
        assertThat(off.state()).isEqualTo("TURNED_OFF_BY_ADMIN");
        assertThat(off.visible()).isTrue();
        assertThat(off.available()).isFalse();
    }

    @Test
    void thisSessionLearnsAndAsksOnlyWhenItShould() {
        agreed(current());
        AuthSession session = AuthSession.builder().id(3L).behaviourCheckRequiredAt(NOW).build();
        when(sessions.current()).thenReturn(Optional.of(session));
        when(sessions.mayTeach(admin, session)).thenReturn(true);
        var recording = service.status();
        assertThat(recording.sessionLearns()).isTrue();
        // "Only record" never asks (FR-92-32).
        assertThat(recording.verifyRequired()).isFalse();

        when(settings.switches()).thenReturn(new Switches(true, false, BehaviourAction.ASK));
        assertThat(service.status().verifyRequired()).isTrue();
    }

    @Test
    void pauseRestartAndWithdraw() {
        BehaviourEnrolment enrolment = agreed(current());

        service.pause();
        assertThat(enrolment.getPausedUntil()).isEqualTo(NOW.plus(BehaviourConsentService.PAUSE));
        verify(behaviourSessions).clearRequestsOf(7L);

        service.restart();
        assertThat(enrolment.getPausedUntil()).isNull();
        verify(blocks).deleteByUserId(7L);
        verify(profiles).deleteByUserId(7L);

        service.withdraw();
        assertThat(enrolment.isAgreed()).isFalse();
        verify(securityEvents).record(SecurityEventType.BEHAVIOUR_CONSENT_WITHDRAWN, SecurityOutcome.SUCCESS, "behaviour-check",
                null, "profiles and blocks deleted");
        ArgumentCaptor<BehaviourConsentEvent> saved = ArgumentCaptor.forClass(BehaviourConsentEvent.class);
        verify(events, org.mockito.Mockito.times(3)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting(BehaviourConsentEvent::getAction)
                .containsExactly(BehaviourConsentAction.PAUSED, BehaviourConsentAction.RESTARTED, BehaviourConsentAction.WITHDRAWN);

        // Withdrawing with nothing agreed still deletes saved data, but records no new consent event.
        service.withdraw();
        verify(blocks, org.mockito.Mockito.times(3)).deleteByUserId(7L);
        verify(events, org.mockito.Mockito.times(3)).save(any());
    }

    @Test
    void exportHasTheHistoryAndTheAveragesNeverTheBlocks() {
        agreed(current());
        BehaviourProfile profile = profile(BehaviourProfileState.READY, 12, 3);
        Map<String, Running> numbers = BehaviourNumbers.learn(Map.of(), Map.of("holdMean", 90.0));
        profile.setNumbers(cipher.encrypt(BehaviourNumbers.writeProfile(numbers)));
        when(profiles.findByUser_IdOrderByIdAsc(7L)).thenReturn(List.of(profile));
        BehaviourConsentEvent given = BehaviourConsentEvent.builder().action(BehaviourConsentAction.GIVEN)
                .textVersion(BehaviourConsentService.TEXT_VERSION).build();
        given.setCreatedAt(NOW);
        when(events.findByUser_IdOrderByCreatedAtAscIdAsc(7L)).thenReturn(List.of(given));

        var export = service.forExport(7L);

        assertThat(export.agreed()).isTrue();
        assertThat(export.consentHistory()).singleElement().satisfies(event -> assertThat(event.action()).isEqualTo("GIVEN"));
        assertThat(export.profiles()).singleElement().satisfies(saved -> {
            assertThat(saved.script()).isEqualTo("OTHER");
            assertThat(saved.numbers()).containsOnlyKeys("holdMean");
            assertThat(saved.numbers().get("holdMean").average()).isEqualTo(90.0);
        });

        when(enrolments.findByUser_Id(8L)).thenReturn(Optional.empty());
        when(profiles.findByUser_IdOrderByIdAsc(8L)).thenReturn(List.of());
        assertThat(service.forExport(8L).agreed()).isFalse();
    }

    private BehaviourEnrolment current() {
        return BehaviourEnrolment.builder().user(admin).agreed(true).textVersion(BehaviourConsentService.TEXT_VERSION)
                .agreedAt(NOW).build();
    }

    private BehaviourEnrolment agreed(BehaviourEnrolment enrolment) {
        when(enrolments.findByUser_Id(7L)).thenReturn(Optional.of(enrolment));
        return enrolment;
    }

    private BehaviourProfile profile(BehaviourProfileState state, int blocks, int days) {
        return BehaviourProfile.builder().user(admin).script(BehaviourScript.OTHER).device(BehaviourProfile.KEYBOARD)
                .state(state).blocks(blocks).days(days).build();
    }
}
