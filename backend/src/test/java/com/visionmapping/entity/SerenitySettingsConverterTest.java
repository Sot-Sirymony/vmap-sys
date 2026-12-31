package com.visionmapping.entity;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.enums.SerenityAccent;
import com.visionmapping.entity.enums.SerenityIntensity;
import com.visionmapping.entity.enums.SerenityLighting;
import com.visionmapping.entity.enums.SerenityScene;
import org.junit.jupiter.api.Test;

/** BRD V146: the settings fit their column, and text that cannot be read never stops an account from loading. */
class SerenitySettingsConverterTest {

    private static final int COLUMN_LENGTH = 600;

    private final SerenitySettingsConverter converter = new SerenitySettingsConverter();

    @Test
    void writesAndReadsTheSameSettings() {
        SerenitySettings settings = new SerenitySettings(SerenityScene.CHERRY_BLOSSOM, SerenityLighting.MORNING,
                SerenityAccent.OCEAN_BLUE, 45, 40, 28, 100, 100, false, SerenityIntensity.MEDIUM, false);

        String text = converter.convertToDatabaseColumn(settings);

        assertThat(text).hasSizeLessThan(COLUMN_LENGTH);
        assertThat(converter.convertToEntityAttribute(text)).isEqualTo(settings);
    }

    @Test
    void nothingStoredIsNothingChosen() {
        assertThat(converter.convertToDatabaseColumn(null)).isNull();
        assertThat(converter.convertToEntityAttribute(null)).isNull();
        assertThat(converter.convertToEntityAttribute(" ")).isNull();
    }

    @Test
    void unreadableTextCountsAsNeverChosen() {
        assertThat(converter.convertToEntityAttribute("{not json")).isNull();
        assertThat(converter.convertToEntityAttribute("{\"scene\":\"A_LATER_SCENE\"}")).isNull();
    }
}
