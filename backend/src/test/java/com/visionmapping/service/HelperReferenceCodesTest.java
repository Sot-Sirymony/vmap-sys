package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.enums.HelperKind;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V38.2: the reference code the helper form suggests. */
class HelperReferenceCodesTest {

    @Test
    void theLetterIsTheProvidersFirstLetterBeforeTheFirstBar() {
        assertThat(HelperReferenceCodes.letter("Udemy | Udemy Instructor | D-003 (#21)", HelperKind.COURSE)).isEqualTo("U");
        assertThat(HelperReferenceCodes.letter("  coursera", HelperKind.COURSE)).isEqualTo("C");
        assertThat(HelperReferenceCodes.letter("123 Books | x", HelperKind.BOOK)).isEqualTo("B");
    }

    @Test
    void withoutALetterInTheProviderTheKindGivesIt() {
        assertThat(HelperReferenceCodes.letter(null, HelperKind.COURSE)).isEqualTo("C");
        assertThat(HelperReferenceCodes.letter("", HelperKind.TOOL)).isEqualTo("T");
        assertThat(HelperReferenceCodes.letter("| Udemy", HelperKind.PERSON)).isEqualTo("P");
        assertThat(HelperReferenceCodes.letter("សៀវភៅ", HelperKind.BOOK)).isEqualTo("B");
    }

    @Test
    void theNumberIsOneMoreThanTheHighestAfterThatLetter() {
        assertThat(HelperReferenceCodes.next("U", List.of())).isEqualTo("U01");
        assertThat(HelperReferenceCodes.next("U", Arrays.asList("U01", " u07 ", "C09", null, "U", "UX3", "U1234567")))
                .isEqualTo("U08");
        assertThat(HelperReferenceCodes.next("U", List.of("U99"))).isEqualTo("U100");
    }
}
