package com.visionmapping.service.situation;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** V134 (FR-134-13, FR-134-14): what is taken out before a text is sent, and whether words stand in it. */
class ResumeTextTest {

    @ParameterizedTest
    @ValueSource(strings = {"dara.sok+cv@example.com", "dara @ example . com", "https://example.com/in/dara?x=1", "www.example.org",
            "linkedin.com/in/dara-sok", "012 345 678", "+855 12 345 678", "(023) 456-7890", "០១២ ៣៤៥ ៦៧៨", "855123456789"})
    void takesContactDetailsOut(String contact) {
        assertThat(ResumeText.clean("Sok Dara | " + contact + " | Data officer").text()).isEqualTo("Sok Dara | […] | Data officer");
    }

    @ParameterizedTest
    @ValueSource(strings = {"2019 - 2021", "01.2019 - 03.2021", "Served 1200 families in 2020", "Score 3.8 of 4.0", "Used Node.js and Excel", "៤២ នាក់"})
    void keepsDatesAndNumbers(String text) {
        assertThat(ResumeText.clean(text).text()).isEqualTo(text);
    }

    @Test
    void shortensALongTextAndSaysSo() {
        ResumeText.Cleaned cleaned = ResumeText.clean("a".repeat(ResumeText.MAX_LENGTH + 5));
        assertThat(cleaned.shortened()).isTrue();
        assertThat(cleaned.text()).hasSize(ResumeText.MAX_LENGTH);
    }

    @Test
    void findsWordsWhateverTheSpacing() {
        String text = "Prepared monthly\n reports, in Excel. រៀបចំ\u200Bរបាយការណ៍";
        assertThat(ResumeText.contains(text, "monthly reports in excel")).isTrue();
        assertThat(ResumeText.contains(text, "រៀបចំរបាយការណ៍")).isTrue();
        assertThat(ResumeText.contains(text, "weekly reports")).isFalse();
        assertThat(ResumeText.contains(text, " … ")).isFalse();
    }
}
