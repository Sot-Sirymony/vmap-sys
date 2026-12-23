package com.visionmapping.service.behaviour;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.enums.BehaviourResult;
import com.visionmapping.service.behaviour.BehaviourNumbers.Running;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** V92 (FR-92-29 to FR-92-31): the comparison, and how numbers are kept. */
class BehaviourCompareTest {

    private final Map<String, Running> profile = BehaviourProfileServiceTest.learned(20);

    @Test
    void theSameRhythmIsUsualAndAVeryDifferentOneIsUnusual() {
        assertThat(BehaviourCompare.compare(profile, BehaviourProfileServiceTest.usual())).isEqualTo(BehaviourResult.USUAL);
        assertThat(BehaviourCompare.compare(profile, BehaviourProfileServiceTest.someoneElse())).isEqualTo(BehaviourResult.UNUSUAL);
    }

    @Test
    void aLittleDifferentIsUnsure() {
        Map<String, Double> block = new HashMap<>();
        BehaviourProfileServiceTest.usual().forEach((name, value) -> block.put(name, value * 1.2));
        assertThat(BehaviourCompare.compare(profile, block)).isEqualTo(BehaviourResult.UNSURE);
    }

    @Test
    void missingOrDamagedNumbersAreNeverUnusual() {
        assertThat(BehaviourCompare.compare(Map.of(), BehaviourProfileServiceTest.someoneElse())).isEqualTo(BehaviourResult.UNSURE);
        assertThat(BehaviourCompare.compare(profile, Map.of("holdMean", Double.NaN))).isEqualTo(BehaviourResult.UNSURE);
        assertThat(BehaviourCompare.compare(BehaviourProfileServiceTest.learned(3), BehaviourProfileServiceTest.someoneElse()))
                .as("too few values").isEqualTo(BehaviourResult.UNSURE);
    }

    @Test
    void usualMouseMovementCalmsAnUnusualTypingBlockButNeverRaisesOne() {
        Map<String, Running> withMouse = new HashMap<>(profile);
        for (int i = 0; i < 10; i++) {
            withMouse = BehaviourNumbers.learn(withMouse, Map.of("speedMean", 0.8 + i * 0.01, "straightness", 0.85 + i * 0.002));
        }
        Map<String, Double> typingOdd = new HashMap<>(BehaviourProfileServiceTest.someoneElse());
        typingOdd.put("speedMean", 0.84);
        typingOdd.put("straightness", 0.86);
        assertThat(BehaviourCompare.compare(withMouse, typingOdd)).isEqualTo(BehaviourResult.UNSURE);

        Map<String, Double> mouseOdd = new HashMap<>(BehaviourProfileServiceTest.usual());
        mouseOdd.put("speedMean", 9.0);
        assertThat(BehaviourCompare.compare(withMouse, mouseOdd)).isEqualTo(BehaviourResult.USUAL);
    }

    @Test
    void profilesAndBlocksSurviveBeingWrittenAndReadAndBadPartsAreLeftOut() {
        Map<String, Running> back = BehaviourNumbers.readProfile(BehaviourNumbers.writeProfile(profile));
        assertThat(back).isEqualTo(profile);
        assertThat(BehaviourNumbers.readProfile("holdMean:x:1:2;unknown:1:1:1;bad;")).isEmpty();
        assertThat(BehaviourNumbers.readProfile(null)).isEmpty();

        Map<String, Double> block = BehaviourProfileServiceTest.usual();
        assertThat(BehaviourNumbers.readBlock(BehaviourNumbers.writeBlock(block))).isEqualTo(block);
        assertThat(BehaviourNumbers.readBlock("holdMean=x;bad;")).isEmpty();
        assertThat(BehaviourNumbers.readBlock(null)).isEmpty();
    }

    @Test
    void theSpreadIsZeroBelowTwoValues() {
        assertThat(Running.EMPTY.spread()).isZero();
        assertThat(Running.EMPTY.add(4).spread()).isZero();
        assertThat(Running.EMPTY.add(2).add(4).spread()).isEqualTo(Math.sqrt(2));
    }
}
