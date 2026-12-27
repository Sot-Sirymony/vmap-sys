package com.visionmapping.dto.response;

import org.jspecify.annotations.Nullable;

/** V111 (FR-111-01): the person's saved time zone; null while none is saved. */
public record TimeZoneResponse(@Nullable String timeZone) {
}
