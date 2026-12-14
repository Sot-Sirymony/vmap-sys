package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.enums.Priority;
import com.visionmapping.service.DreamClarity.Part;
import com.visionmapping.service.DreamClarity.PartState;
import com.visionmapping.service.DreamClarity.State;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V56 (FR-56-03, NFR-56-03): the rule-based clarity check, part by part. */
class DreamClarityTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);

    @Test
    void aVagueDreamIsNotClearAndSaysWhy() {
        List<PartState> parts = DreamClarity.check("Get fit", "yes", null, null, null, TODAY);
        assertThat(parts).extracting(PartState::state).containsExactly(State.COULD_BE_CLEARER, State.COULD_BE_CLEARER, State.MISSING,
                State.MISSING, State.MISSING);
        assertThat(parts).extracting(PartState::hint).containsExactly("TITLE_VAGUE", "WHY_SHORT", "SUCCESS_MISSING", "DATE_MISSING",
                "PRIORITY_MISSING");
        assertThat(DreamClarity.clearCount(parts)).isZero();
    }

    @Test
    void aClearDreamPassesEveryPart() {
        List<PartState> parts = DreamClarity.check("Run a 5 km race with my sister",
                "I want the energy to play with my children and stay well", "Run 5 km without stopping", TODAY.plusMonths(6),
                Priority.HIGH, TODAY);
        assertThat(parts).allMatch(part -> part.state() == State.CLEAR && part.hint() == null);
        assertThat(DreamClarity.clearCount(parts)).isEqualTo(4);
    }

    @Test
    void generalWordsAloneAreNotSpecificEvenWithEnoughWords() {
        assertThat(DreamClarity.title("Be happy and rich").state()).isEqualTo(State.COULD_BE_CLEARER);
        assertThat(DreamClarity.title("Own a small home").state()).isEqualTo(State.CLEAR);
        assertThat(DreamClarity.title("  ").state()).isEqualTo(State.MISSING);
    }

    @Test
    void successNeedsANumberADateOrATestWord() {
        assertThat(DreamClarity.success("Feel fit").state()).isEqualTo(State.COULD_BE_CLEARER);
        assertThat(DreamClarity.success("Lose 5 kg").state()).isEqualTo(State.CLEAR);
        assertThat(DreamClarity.success("Pass the driving test").state()).isEqualTo(State.CLEAR);
        assertThat(DreamClarity.success("Swim every morning").state()).isEqualTo(State.CLEAR);
        // A test word inside another word does not count.
        assertThat(DreamClarity.success("Feel everyday calm").state()).isEqualTo(State.COULD_BE_CLEARER);
        assertThat(DreamClarity.success("ស្រកទម្ងន់ ៥ គីឡូ").state()).isEqualTo(State.CLEAR);
    }

    @Test
    void aDateMustBeAfterToday() {
        assertThat(DreamClarity.date(TODAY.minusMonths(1), TODAY).hint()).isEqualTo("DATE_PASSED");
        assertThat(DreamClarity.date(TODAY, TODAY).state()).isEqualTo(State.COULD_BE_CLEARER);
        assertThat(DreamClarity.date(TODAY.plusDays(1), TODAY).state()).isEqualTo(State.CLEAR);
    }

    @Test
    void khmerCountsLettersAndTakesOutGeneralWords() {
        // "Be happy": only general words, so not specific.
        assertThat(DreamClarity.title("ក្លាយជាអ្នកសប្បាយ").state()).isEqualTo(State.COULD_BE_CLEARER);
        // "Open a small coffee shop in my village".
        assertThat(DreamClarity.title("បើកហាងកាហ្វេតូចមួយនៅភូមិខ្ញុំ").state()).isEqualTo(State.CLEAR);
        assertThat(DreamClarity.why("ដើម្បីគ្រួសារ").state()).isEqualTo(State.COULD_BE_CLEARER);
        assertThat(DreamClarity.why("ដើម្បីឱ្យកូនៗរបស់ខ្ញុំមានអនាគតល្អ និងបានរៀនសូត្រខ្ពស់").state()).isEqualTo(State.CLEAR);
    }

    @Test
    void everyPartHasAHint() {
        assertThat(DreamClarity.HINTS).containsOnlyKeys(Part.values());
    }
}
