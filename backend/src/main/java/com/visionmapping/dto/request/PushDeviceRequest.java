package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/** V87 (FR-87-17): what a browser gives when it subscribes, and a name the person will recognise. */
public record PushDeviceRequest(
        @NotBlank @Size(max = 1000) String endpoint,
        @NotBlank @Size(max = 100) String p256dh,
        @NotBlank @Size(max = 40) String auth,
        @NotBlank @Size(max = 60) String label,
        // V118 (FR-118-20): the row of this device that stopped, when it is turned on again.
        @Nullable @Positive Long replaces) {
}
