package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * fieldLabels renames form fields by key; the set of fields itself cannot change here. version (V119, NFR-119-02) is the
 * version of the text the change started from; without it the save is not compared with anything.
 */
public record ModuleContentRequest(
        @NotBlank @Size(max = 160) String title,
        @NotBlank @Size(max = 600) String summary,
        @NotBlank @Size(max = 3000) String guidance,
        @NotBlank @Size(max = 1000) String exerciseInstructions,
        @Size(max = 50) Map<@Size(max = 60) String, @Size(max = 200) String> fieldLabels,
        @PositiveOrZero @Nullable Integer version
) {
    public ModuleContentRequest {
        fieldLabels = Copies.map(fieldLabels);
    }
}
