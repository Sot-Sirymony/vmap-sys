package com.visionmapping.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * BRD V146: {@link SerenitySettings} as text in one column. Reading is lenient,
 * like the rest of the appearance (BR-33): text this version cannot read counts
 * as "never chosen", so a theme can never stop someone from signing in.
 */
@Converter
public class SerenitySettingsConverter implements AttributeConverter<SerenitySettings, String> {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    @Override
    public String convertToDatabaseColumn(SerenitySettings settings) {
        return settings == null ? null : MAPPER.writeValueAsString(settings);
    }

    @Override
    public SerenitySettings convertToEntityAttribute(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        try {
            return MAPPER.readValue(text, SerenitySettings.class);
        } catch (JacksonException unreadable) {
            return null;
        }
    }
}
