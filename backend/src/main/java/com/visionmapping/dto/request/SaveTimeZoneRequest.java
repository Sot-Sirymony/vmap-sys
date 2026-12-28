package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V111 (FR-111-02): onlyIfNone is the browser's zone at the first visit; it never replaces a saved one. */
public record SaveTimeZoneRequest(@NotBlank @Size(max = 60) String timeZone, boolean onlyIfNone) {
}
