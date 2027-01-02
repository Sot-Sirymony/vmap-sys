package com.visionmapping.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** V140 (FR-140-06): the YouVersion ID of the Khmer version, and the switch. A field left out keeps its value. */
public record BibleSettingsRequest(@NotNull @Min(1) @Max(999999) Integer khmerVersionId, Boolean useForKhmer) {
}
