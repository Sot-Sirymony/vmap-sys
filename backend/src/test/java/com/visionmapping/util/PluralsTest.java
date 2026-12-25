package com.visionmapping.util;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** V102 (FR-102-24): a number stands with the right word. */
class PluralsTest {

    @Test
    void picksTheWordForTheNumber() {
        assertThat(Plurals.count(1, "device", "devices")).isEqualTo("1 device");
        assertThat(Plurals.count(0, "device", "devices")).isEqualTo("0 devices");
        assertThat(Plurals.count(3, "device", "devices")).isEqualTo("3 devices");
    }

    @Test
    void theMarkAndTheVerbFollowTheNumberBeforeThem() {
        assertThat(Plurals.resolve("%d item(s) need a decision.", 1)).isEqualTo("%d item needs a decision.");
        assertThat(Plurals.resolve("%d item(s) need a decision.", 2L)).isEqualTo("%d items need a decision.");
        assertThat(Plurals.resolve("%d%% done, %d task(s) or step(s) are open", 1, 5)).isEqualTo("%d%% done, %d tasks or steps are open");
        assertThat(Plurals.resolve("- %s: %d task(s)", "1", 1)).isEqualTo("- %s: %d task");
        assertThat(Plurals.resolve("Nothing to change %d", 1)).isEqualTo("Nothing to change %d");
    }
}
