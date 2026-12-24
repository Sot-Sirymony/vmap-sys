package com.visionmapping.service.behaviour;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.BehaviourBlock;
import com.visionmapping.entity.BehaviourProfile;
import com.visionmapping.entity.enums.BehaviourProfileState;
import com.visionmapping.entity.enums.BehaviourResult;
import com.visionmapping.entity.enums.BehaviourScript;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourProfileRepository;
import com.visionmapping.service.behaviour.BehaviourNumbers.Running;
import com.visionmapping.service.support.SecretCipher;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HashMap;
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

/** V92 (FR-92-24 to FR-92-31, NFR-92-09, D-92-7): learning, comparing and the nightly clean-up. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BehaviourProfileServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-23T08:00:00Z");

    @Mock private BehaviourProfileRepository profiles;
    @Mock private BehaviourBlockRepository blocks;
    @Mock private AppUserRepository users;
    @Mock private BehaviourConsentService consent;

    private final SecretCipher cipher = new SecretCipher("a-test-key-that-is-long-enough-1234567890", "jwt-secret");
    private final AppUser person = AppUser.builder().id(7L).fullName("Pat P").role("USER").build();
    private BehaviourProfileService service;

    @BeforeEach
    void setUp() {
        service = new BehaviourProfileService(profiles, blocks, users, consent, cipher, Clock.fixed(NOW, ZoneOffset.UTC));
        when(profiles.findByUser_IdAndScriptAndDevice(any(), any(), any())).thenReturn(Optional.empty());
        when(profiles.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    @Test
    void aFirstBlockStartsAProfileThatOnlyLearnsAndIsSealed() {
        BehaviourProfileService.Outcome outcome = service.record(person, 3L, BehaviourScript.KHMER, usual(), true);

        assertThat(outcome.result()).isEqualTo(BehaviourResult.LEARNING);
        assertThat(outcome.warning()).isFalse();
        ArgumentCaptor<BehaviourProfile> saved = ArgumentCaptor.forClass(BehaviourProfile.class);
        verify(profiles).save(saved.capture());
        assertThat(saved.getValue().getScript()).isEqualTo(BehaviourScript.KHMER);
        assertThat(saved.getValue().getBlocks()).isOne();
        assertThat(saved.getValue().getDays()).isOne();
        assertThat(saved.getValue().getNumbers()).doesNotContain("holdMean");
        ArgumentCaptor<BehaviourBlock> block = ArgumentCaptor.forClass(BehaviourBlock.class);
        verify(blocks).save(block.capture());
        assertThat(block.getValue().isLearned()).isTrue();
        assertThat(cipher.decrypt(block.getValue().getNumbers())).hasValueSatisfying(text -> assertThat(text).contains("holdMean=95.0"));
    }

    @Test
    void aSessionThatMayNotTeachKeepsTheBlockButLearnsNothing() {
        service.record(person, 3L, BehaviourScript.OTHER, usual(), false);

        ArgumentCaptor<BehaviourProfile> saved = ArgumentCaptor.forClass(BehaviourProfile.class);
        verify(profiles).save(saved.capture());
        assertThat(saved.getValue().getBlocks()).isZero();
        assertThat(saved.getValue().getNumbers()).isNull();
    }

    @Test
    void itIsReadyAfterTenBlocksOnThreeDays() {
        BehaviourProfile profile = profile(BehaviourProfileState.LEARNING, 9, 2, learned(9));
        profile.setLastDay(LocalDate.of(2026, 12, 22));
        when(profiles.findByUser_IdAndScriptAndDevice(any(), any(), any())).thenReturn(Optional.of(profile));

        service.record(person, 3L, BehaviourScript.OTHER, usual(), true);

        assertThat(profile.getBlocks()).isEqualTo(10);
        assertThat(profile.getDays()).isEqualTo(3);
        assertThat(profile.getState()).isEqualTo(BehaviourProfileState.READY);
        service.record(person, 3L, BehaviourScript.OTHER, usual(), true);
        assertThat(profile.getDays()).as("the same day counts once").isEqualTo(3);
    }

    @Test
    void tenBlocksOnOneDayAreNotEnough() {
        BehaviourProfile profile = profile(BehaviourProfileState.LEARNING, 12, 1, learned(12));
        profile.setLastDay(LocalDate.of(2026, 12, 23));
        when(profiles.findByUser_IdAndScriptAndDevice(any(), any(), any())).thenReturn(Optional.of(profile));

        service.record(person, 3L, BehaviourScript.OTHER, usual(), true);

        assertThat(profile.getState()).isEqualTo(BehaviourProfileState.LEARNING);
    }

    @Test
    void threeUnusualBlocksInARowRaiseOneWarningAndAreNotLearned() {
        BehaviourProfile profile = profile(BehaviourProfileState.READY, 20, 4, learned(20));
        when(profiles.findByUser_IdAndScriptAndDevice(any(), any(), any())).thenReturn(Optional.of(profile));

        assertThat(service.record(person, 3L, BehaviourScript.OTHER, someoneElse(), true).warning()).isFalse();
        assertThat(service.record(person, 3L, BehaviourScript.OTHER, someoneElse(), true).warning()).isFalse();
        BehaviourProfileService.Outcome third = service.record(person, 3L, BehaviourScript.OTHER, someoneElse(), true);

        assertThat(third.result()).isEqualTo(BehaviourResult.UNUSUAL);
        assertThat(third.warning()).isTrue();
        assertThat(profile.getUnusualStreak()).isZero();
        assertThat(profile.getBlocks()).as("unusual blocks never teach").isEqualTo(20);
    }

    @Test
    void aUsualBlockBreaksTheRowAndIsLearned() {
        BehaviourProfile profile = profile(BehaviourProfileState.READY, 20, 4, learned(20));
        profile.setUnusualStreak(2);
        when(profiles.findByUser_IdAndScriptAndDevice(any(), any(), any())).thenReturn(Optional.of(profile));

        BehaviourProfileService.Outcome outcome = service.record(person, 3L, BehaviourScript.OTHER, usual(), true);

        assertThat(outcome.result()).isEqualTo(BehaviourResult.USUAL);
        assertThat(profile.getUnusualStreak()).isZero();
        assertThat(profile.getBlocks()).isEqualTo(21);
    }

    @Test
    void aSixthProfileIsNotStarted() {
        when(profiles.countByUser_Id(7L)).thenReturn(5L);

        assertThat(service.record(person, 3L, BehaviourScript.KHMER, usual(), true).result()).isEqualTo(BehaviourResult.UNSURE);
        verify(profiles, never()).save(any());
        verify(blocks, never()).save(any());
    }

    @Test
    void afterVerifyingTheSessionsWaitingBlocksAreLearned() {
        BehaviourProfile profile = profile(BehaviourProfileState.READY, 20, 4, learned(20));
        profile.setUnusualStreak(2);
        BehaviourBlock mine = BehaviourBlock.builder().user(person).profile(profile).sessionId(3L)
                .numbers(cipher.encrypt(BehaviourNumbers.writeBlock(someoneElse()))).result(BehaviourResult.UNUSUAL).build();
        AppUser other = AppUser.builder().id(8L).build();
        BehaviourProfile theirs = profile(BehaviourProfileState.READY, 20, 4, learned(20));
        theirs.setUser(other);
        BehaviourBlock notMine = BehaviourBlock.builder().user(other).profile(theirs).sessionId(3L)
                .numbers(cipher.encrypt(BehaviourNumbers.writeBlock(usual()))).result(BehaviourResult.UNUSUAL).build();
        when(blocks.findBySessionIdAndLearnedFalseAndResultInAndCreatedAtAfterOrderByIdAsc(eq(3L), any(), any()))
                .thenReturn(List.of(mine, notMine));

        assertThat(service.learnFromSession(person, 3L)).isOne();
        assertThat(mine.isLearned()).isTrue();
        assertThat(notMine.isLearned()).isFalse();
        assertThat(profile.getBlocks()).isEqualTo(21);
        assertThat(profile.getUnusualStreak()).isZero();
    }

    @Test
    void theNightlyJobKeepsProfilesOfPeopleItIsStillOpenTo() {
        AppUser gone = AppUser.builder().id(9L).build();
        when(blocks.deleteCreatedBefore(any())).thenReturn(4);
        when(profiles.findUserIdsUnchangedSince(any())).thenReturn(List.of(7L, 9L, 11L));
        when(users.findById(7L)).thenReturn(Optional.of(person));
        when(users.findById(9L)).thenReturn(Optional.of(gone));
        when(users.findById(11L)).thenReturn(Optional.empty());
        when(consent.allowed(person)).thenReturn(true);
        when(consent.allowed(gone)).thenReturn(false);

        service.deleteOldData();

        verify(blocks).deleteCreatedBefore(NOW.minus(BehaviourProfileService.BLOCKS_KEPT));
        verify(consent, never()).deleteData(7L);
        verify(consent).deleteData(9L);
        verify(consent).deleteData(11L);
    }

    @Test
    void theNightlyJobWithNothingToDoDeletesNothing() {
        when(profiles.findUserIdsUnchangedSince(any())).thenReturn(List.of());
        BehaviourConsentService unused = mock(BehaviourConsentService.class);

        service.deleteOldData();

        verify(consent, never()).deleteData(anyLong());
        verify(unused, never()).deleteData(anyLong());
    }

    private BehaviourProfile profile(BehaviourProfileState state, int blockCount, int days, Map<String, Running> numbers) {
        return BehaviourProfile.builder().id(1L).user(person).script(BehaviourScript.OTHER).device(BehaviourProfile.KEYBOARD)
                .state(state).blocks(blockCount).days(days).lastDay(LocalDate.of(2026, 12, 20))
                .numbers(cipher.encrypt(BehaviourNumbers.writeProfile(numbers))).build();
    }

    /** A profile that learned the same usual rhythm, with a little natural variation, this many times. */
    static Map<String, Running> learned(int times) {
        Map<String, Running> numbers = Map.of();
        for (int i = 0; i < times; i++) {
            double wobble = (i % 3 - 1) * 0.05;
            Map<String, Double> block = new HashMap<>();
            usual().forEach((name, value) -> block.put(name, value * (1 + wobble)));
            numbers = BehaviourNumbers.learn(numbers, block);
        }
        return numbers;
    }

    static Map<String, Double> usual() {
        Map<String, Double> numbers = new HashMap<>();
        numbers.put("holdMean", 95.0);
        numbers.put("holdSd", 20.0);
        numbers.put("holdMedian", 92.0);
        numbers.put("flightMean", 160.0);
        numbers.put("flightSd", 60.0);
        numbers.put("flightP10", 80.0);
        numbers.put("flightMedian", 150.0);
        numbers.put("flightP90", 260.0);
        numbers.put("pauseRate", 0.04);
        numbers.put("backspaceRate", 0.06);
        return numbers;
    }

    static Map<String, Double> someoneElse() {
        Map<String, Double> numbers = new HashMap<>();
        usual().forEach((name, value) -> numbers.put(name, value * 2.5));
        return numbers;
    }
}
