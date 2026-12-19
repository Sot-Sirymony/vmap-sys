package com.visionmapping.service.connector.mcp;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

/** FR-73-01: describe_kinds shows a field's allowed values and whether the app requires it. */
class McpCatalogChoicesTest {

    record Sample(
            @NotNull @Pattern(regexp = "^(OPEN|COMPLETE)$") String status,
            @Pattern(regexp = "RESOURCES|PEOPLE") String row,
            @Pattern(regexp = "^(|\\d{4}-\\d{2}-\\d{2})$") String week,
            @NotBlank String title,
            LocalDate due) {
    }

    @Test
    void plainWordListsBecomeChoices() {
        assertThat(McpCatalog.choices("^(OPEN|COMPLETE)$")).containsExactly("OPEN", "COMPLETE");
        assertThat(McpCatalog.choices("RESOURCES|PEOPLE")).containsExactly("RESOURCES", "PEOPLE");
        assertThat(McpCatalog.choices("^(SKILL|RESOURCE)$")).containsExactly("SKILL", "RESOURCE");
    }

    @Test
    void otherPatternsAreNotChoices() {
        assertThat(McpCatalog.choices("^(|\\d{4}-\\d{2}-\\d{2})$")).isEmpty();
        assertThat(McpCatalog.choices("en|km|")).isEmpty();
        assertThat(McpCatalog.choices("^ONLY$")).isEmpty();
    }

    @Test
    void typeTextAddsChoicesAndRequired() {
        var components = Sample.class.getRecordComponents();
        assertThat(McpCatalog.typeText(components[0])).isEqualTo("one of OPEN, COMPLETE, required");
        assertThat(McpCatalog.typeText(components[1])).isEqualTo("one of RESOURCES, PEOPLE");
        assertThat(McpCatalog.typeText(components[2])).isEqualTo("text");
        assertThat(McpCatalog.typeText(components[3])).isEqualTo("text, required");
        assertThat(McpCatalog.typeText(components[4])).isEqualTo("date YYYY-MM-DD");
    }
}
