package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * FR-78: an admin's view of one module in one language. translated is false when it is showing English.
 * V119: version names this text (0 while the language has none), and previous is the text from before the last change.
 */
public record ModuleContentResponse(
        Integer number,
        Integer position,
        String language,
        boolean translated,
        String title,
        String summary,
        String guidance,
        String exerciseInstructions,
        List<LearningModuleDetailResponse.Field> fields,
        Integer version,
        @Nullable PreviousText previous
) {
    public ModuleContentResponse {
        fields = Copies.list(fields);
    }

    /** V119 (FR-119-10): the earlier text, and who replaced it when. */
    public record PreviousText(
            String title,
            String summary,
            String guidance,
            String exerciseInstructions,
            List<LearningModuleDetailResponse.Field> fields,
            @Nullable Instant replacedAt,
            @Nullable String replacedBy
    ) {
        public PreviousText {
            fields = Copies.list(fields);
        }
    }
}
