package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.SearchKind;
import org.jspecify.annotations.Nullable;

/** V98 (FR-98-19 to FR-98-21): one record found by Search, with where it belongs. */
public record SearchResultResponse(
        SearchKind kind,
        Long id,
        @Nullable String code,
        String title,
        @Nullable String parentTitle
) {
}
