package com.visionmapping.dto.response;

import java.time.Instant;
import org.jspecify.annotations.Nullable;

/**
 * V140 (FR-140-03, FR-140-07): the connection as an admin sees it. {@code keySource} is DATABASE, ENVIRONMENT or
 * NONE; the key itself is never here.
 */
public record BibleSettingsResponse(
        String keySource,
        boolean keyReadable,
        @Nullable String keyLast4,
        @Nullable Instant keyUpdatedAt,
        @Nullable String keyUpdatedBy,
        int khmerVersionId,
        boolean useForKhmer,
        @Nullable Instant lastTestAt,
        @Nullable Boolean lastTestOk,
        @Nullable String lastTestMessage) {
}
