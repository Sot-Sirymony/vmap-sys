package com.visionmapping.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record AttitudeCheckInRequest(
        // V52 (FR-52-14): optional, so a note can be saved on its own.
        @Min(1) @Max(5) Integer score,
        @Size(max = 1000) String note
) {
}
